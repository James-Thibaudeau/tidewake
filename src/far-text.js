// Every line the far sea shows a player (Phase 24: far.js, far-crossing.js, ui/stores.js, ui/far-chart.js,
// ui/book.js, ashore/cairn-play.js): provisions at the Stores, the edge's card, the shipwright on why the current
// turned you, the crossing out and home, provisions at sea and running out, the chart's far page, naming and the
// title block, his last cairn and its page, the far harbor and the two fishing villages (far-port.js), Sable there
// (far-sable.js), the house on the hill, Wren's calls and what his crew say out there (far-crew.js), and the pressed-flower
// book's far page.
//
// The words are docs/far-sea-text.md, approved 2026-12-23: a line changed here is changed there too. What that
// file has no line for is a plain label (the chart's buttons and counts, the days left at sea, the far edges'
// warning, the race's title and goal), and says nothing in anybody's voice. What Grandma says of it
// is in home-text.js, and what is said on foot in the three ports in town-text.js.
//
// Pure: no three.js and no DOM.

export const FAR_TEXT = {
  // the edge's card (showFound: title, text, main and later)
  edge: {
    out: { title: 'Past here the chart is blank.', text: 'The current that always turned you back has let go of her. Ahead is open sea, and no chart has a single line on it.', main: 'Sail on', later: 'Not today' },
    home: { title: 'Turn for home?', text: 'The crossing back takes none of your stores.', main: 'Turn for home', later: 'Not today' },
    // (a toast: his ship at the edge, too few stores aboard)
    stores: 'Not enough in her lockers for the crossing. Take on provisions at Port Haven.',
  },
  // the shipwright at Port Haven, the first time the current turned a ship for each reason (mayCross's keys)
  shipwright: {
    own: 'Shipwright: "Turned you back, did it? That current turns anything with a small hold and no one to stand a watch. His ship has the lockers for a long voyage. Take her."',
    stores: 'Shipwright: "You\'ll want more than a sandwich out there. The Stores sell provisions by the day. Fill her up."',
  },
  // the crossing's scene: what is said as it goes (at: seconds in; a line with a `sub` is a banner), out and home
  crossing: {
    out: [
      { at: 4, text: 'Off the chart', sub: 'Open sea, two days of it' },
      { at: 18, text: 'Day one. Nothing but swell, all the way round.' },
      { at: 34, text: 'Day two. A strange bird rides the yard for an hour, then flies on ahead.' },
    ],
    home: [
      { at: 44, text: 'Home waters', sub: "Port Haven's light, right where you left it" },
    ],
    // land in sight: a banner (the first crossing's, then every later one's), and who says so
    first: { text: 'Land', sub: 'A smudge on the horizon, where no chart has anything' },
    again: { text: 'Past the edge', sub: 'The far sea' },
    // (and, with Wren aboard, she calls it instead: call.ahead)
    land: 'A smudge on the horizon, dead ahead.',
  },
  // Wren's calls, once she is aboard (far-calls.js says which): {side} is one of `sides`, {points} one of `points`
  call: {
    ahead: 'Land! Dead ahead!',
    bow: 'Land! {points} points to {side}!',
    beam: 'Land on the {side} beam!',
    astern: "Land astern! We sailed right past it. Don't tell anyone.",
    reef: 'Rocks! Broken water off the {side} bow!',
    harbor: 'Sails! A town, and three piers!',
    sides: { port: 'port', starboard: 'starboard' },
    points: { 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six' },
  },
  // his old crew, those who are aboard (crew-rules.js CREW), each line said once: on the crossing, at sea after you have
  // named an island ({island}, the last one named), and at his cairn
  crew: {
    hattie: { cross: "Two days of my soup and not one complaint. I'll take that as a yes.", sea: "{island}! I'll make a soup and call it that. You'll like it, or else.", cairn: 'A pile of stones and a page, and not a crumb. He never could pack a proper lunch.' },
    bram: { cross: "Forty years at sea and I've never been off the chart. Hold the mast, someone. I want to sing.", sea: '{island}. Good name. Short enough to shout in a gale.', cairn: "He went past the edge and never told me. I'd have come, you know. I'd have steered." },
    wren: { cross: "Nothing ahead but ocean. Best view I've had in twenty years.", sea: "I see three more out there you haven't named. Hurry up.", cairn: "He always made me call land first, then said he'd seen it. This one he really did see first." },
    chips: { cross: "Listen to her creak. That's a happy ship, that is.", sea: "{island}. I'll carve you a sign for it. Measure twice.", cairn: "He built it well, for a man who couldn't put up a shelf. Not one stone's moved." },
    ingrid: { cross: 'No chart, no soundings, no idea. Wonderful. Wake me if we hit anything.', sea: "{island}. I'll ink it in properly when we're home.", cairn: "That's his hand on the page. I'd know it anywhere. It's dreadful." },
    pip: { cross: "Can I steer? Just for a bit? I won't tell anyone it was a gale this time.", sea: '{island}! Can the next one be called Pip? Just a little one.', cairn: 'He told me once that the best islands are the ones you go back for. I thought he meant Port Haven.' },
  },
  // the provisions shelf at the Stores (Port Haven, once his ship is launched and sailed with Grandma)
  stores: {
    name: 'Provisions',
    about: 'Food and fresh water for a long voyage, by the day. Her lockers hold {days} days.',
    aboard: 'Aboard: {days} days',
    aboardOne: 'Aboard: 1 day',
    full: 'Her lockers are full.',
    hisOnly: 'Only his ship has lockers for a long voyage.',
    one: 'Buy a day: {gold} gold',
    fill: 'Fill her lockers: {gold} gold',
  },
  // at sea out there
  sea: {
    days: '{n} days of stores left.',
    day: 'One day of stores left. When they run out, the crew will take her home.',
    low: 'Less than a day of stores left',
    out: 'The last of the stores is gone. The crew turn her for home. Your gold is safe in the hold.',
    turnHome: 'Turn for home',
    edge: 'The far edge: the current turns you back',
    // (24.9: something seen out there, and somebody at Port Haven who will want to hear of it. `news` is a toast, the first
    // time on a voyage; `keeps` follows the report's own line in the journal; `wayIn` is a place in the Sightings log: "east of …")
    news: 'News from out here keeps until you are home.',
    keeps: 'it keeps until you are home',
    wayIn: 'where you came in, past the edge',
  },
  // the chart's far page (24.3: ui/far-chart.js), drawn as you go; the page-turn button names the other page
  chart: {
    title: 'Past the edge',
    home: 'Sea Chart',
    toFar: 'Past the edge',
    toHome: 'Home waters',
    blank: 'Nothing here yet but you.',
    wayIn: 'Where you came in',
    unnamed: 'Unnamed island',
    his: 'Named by him',
    named: 'Islands named',
    seen: 'Seen',
    day: 'Day',
    change: 'Change a name: tap an island',
    notHere: 'Names can be changed in port.',
  },
  // naming a far island (24.3: far.js, ui/far-chart.js): the card the first time on its beach, and in port to change it
  name: {
    title: 'Nobody has named this island.',
    rename: 'A new name for {island}',
    text: "It's yours to name. Pick one of these, or write your own.",
    own: 'Write my own',
    later: 'Later',
    ok: 'Name it',
    bad: 'Letters, spaces, hyphens and apostrophes only, up to {n} letters.',
    taken: "There's an island called that already.",
    done: "{island}. It's on your chart now, in your own hand.",
  },
  // his last cairn (24.5: ashore/cairn-play.js), on the island nearest the way in: the one far island he named
  cairn: {
    name: 'Far Enough',
    banner: 'Named already, in a hand you know',
    prompt: 'Lift the top stone',
    eyebrow: 'A page under a stone',
    title: 'As far as he got',
    page: "Past the edge of every chart, and the islands go on and on. I could name them for the rest of my life. I thought about it for a whole afternoon, sitting on this beach. Then I thought about the kettle, and who'd be filling it. So this is as far as I go. Whoever comes next: they're yours. Choose better names than I did.",
    sign: 'Turned for home, and glad to',
    main: 'Onward',
    after: 'Everything past here is yours to name.',
  },
  // the far harbor (24.6b: far-port.js): first sight of it (a banner), the first time you dock (a toast), and coming to there after a wreck
  harbor: {
    name: 'Rowanmouth',
    banner: 'Three piers, and a house on the hill',
    found: '{harbor} is on your chart. You can bank, save and mend here, and buy provisions.',
    wake: 'You come to on the quay at {harbor}, with a blanket round you and a crowd asking questions.',
    // what the harbor is saying, one a day (far-rules.js harborTalk says which)
    talkEyebrow: 'Harbor talk',
    talk: {
      sails: { title: 'The crimson sails', text: "Everyone here remembers them. Every spring they'd sail off the edge of the world, and every autumn they'd come back with a story about a slow boat." },
      shut: { title: 'The house on the hill', text: 'Its shutters have been closed for years. Nobody says whose it was.' },
      sold: { title: 'The house on the hill', text: "It was the captain's. The crimson sails, that is. Sold, to buy a faster ship. People here think that was exactly like her." },
      lit: { title: 'The house on the hill', text: "The lamp's lit every night now. Nobody asks who paid. Everybody knows." },
      chart: { title: 'The new chart', text: 'A copy of your far page is pinned up in the harbor office. The harbormaster has corrected your spelling of three islands, in pencil.' },
    },
  },
  // the two fishing villages (24.7), as `harbor`; what each is saying, one a day, in this order (far-rules.js villageTalk)
  villages: {
    north: {
      name: 'Warmwell',
      banner: 'Snow on the roofs, and steam all along the shore',
      found: 'Warmwell is on your chart. You can bank, save and mend here, and buy provisions.',
      wake: "You come to in Warmwell, up to your chin in a hot spring, with somebody's grandad keeping an eye on you.",
      talk: [
        { title: 'The springs', text: 'Nobody in Warmwell stays cold for long. Fish all morning in the snow, sit in the springs all afternoon.' },
        { title: 'Lunch', text: "Lower a basket of eggs into the hottest pool and count to three hundred. That's lunch. Count to four hundred and it's an argument." },
        { title: 'The crimson sails', text: 'They used to put in here every spring on the way north, for a soak. The captain always took the hottest pool and said it was lukewarm.' },
      ],
    },
    south: {
      name: 'Lionhead',
      banner: 'Red roofs, and a light five roofs high',
      found: 'Lionhead is on your chart. You can bank, save and mend here, and buy provisions.',
      wake: "You come to on the floor of the light at Lionhead, under a dry blanket, with the lamp-keeper's cat asleep on your feet.",
      talk: [
        { title: 'The light', text: "Five roofs, five lamps. The lamp-keeper lights them all at dusk and comes down when the last boat is in. Some nights that's morning." },
        { title: 'The lion-dogs', text: "There's a clay one on every ridge, to keep the weather off the house. The one on the bakery faces the wrong way. The bakery has never once been rained on, so nobody will turn it round." },
        { title: 'The crimson sails', text: 'They came south once a year for the fishing. The captain swam out to the reef every morning, and beat everyone back.' },
      ],
    },
  },
  // Sable out there, once their story is done (far-sable.js): the race in off the last island, the town on the quay after it
  // (story cards), and by the Redwing at the third pier from then on, a line a day (`up`: once they sleep at the house)
  sable: {
    title: 'The race in',
    goal: 'To the third pier',
    hail: ['{captain}! You came! Past the edge and everything.', "See the third pier? That's ours. Race you to it. Just for fun. Mostly."],
    prompt: 'Race Sable to the third pier',
    win: "You beat me into my own harbor. They'll never let me forget this.",
    lose: "Mine! I know every rock in this water. That's not cheating, it's growing up here.",
    quay: [
      { art: 'farHarbor', title: 'The quay', text: 'The whole town is on the quay. Someone rings a bell, and children are running along the piers shouting "Crimson sails!" Then they see your ship coming in behind, and go quiet, and look at each other.' },
      { art: 'boat', title: 'The slow boat', text: 'An old woman with a stick walks right to the edge of the quay and looks at your ship for a long time. "The slow boat," she says at last. "Well, I never. The captain used to talk about that ship every winter. Welcome to {harbor}, grandchild."' },
      { art: 'redwing', title: 'Sable', text: 'Sable is red to the ears. "I told them about you. I may have made you sound taller." They shove their hands in their pockets. "Come on. I\'ll show you where we keep the good biscuits."' },
    ],
    card: 'By the third pier',
    pier: [
      "Third pier. I told you I'd get it wrong. I got it right first time.",
      "Grandmother learned to sail in this harbor. So did I. I hit that post there. Don't look at it.",
      'How do I cross with no crew? Same as her. A lot of biscuits, and not much sleep.',
      'I named nothing on the way over, you know. Not one island. Grandmother thought naming things was showing off. I think she was jealous.',
    ],
    up: "I sleep up at the house now. The Redwing sulks. She'll get over it.",
  },
  // the house on the hill: the board's card, only after the Deep, and what each share does; then the lamp (story cards)
  house: {
    title: 'The house on the hill',
    text: 'For sale again. The roof leaks, the shutters hang, and the garden has gone wild. Sable sold it to buy the Redwing, and has never once walked up to look at it.',
    shares: ['The roof', 'The shutters', 'The garden'],
    pay: 'Pay for the {share}: {gold} gold',
    paid: [
      'New slates on the roof. Down in the town, people are asking who bought it. Nobody knows.',
      'The shutters are mended and painted crimson. Of course they are.',
      'The garden is dug and planted, with a bench where you can see the whole harbor.',
    ],
    light: [
      { art: 'hillLamp', title: 'A light on the hill', text: 'At dusk the whole of {harbor} looks up. In the house on the hill, a lamp is lit in the front window, the way one is above Port Haven every night.' },
      { art: 'redwing', title: 'Sable', text: 'Sable is on the quay, staring up at the hill. "Somebody\'s lit Grandmother\'s window." They don\'t look at you. "Somebody impossible." A long breath. "Come up for supper, {captain}. I\'ll cook. Her recipe. It was always terrible."' },
    ],
  },
  // the pressed-flower book's far page (24.4: ui/book.js)
  book: {
    title: 'Past the Edge',
    line: 'A flower from every island you named, as he brought her one from every island he named.',
  },
  // the title block (every island you name named)
  map: {
    title: 'Past the edge',
    by: 'Charted and named by {captain}',
    day: 'Day {day}',
    banner: 'A finished map',
    bannerSub: 'Every island past the edge has a name',
  },
};

/** A line with {key}s filled in from `vars`. */
export const fillFar = (s, vars = {}) => String(s).replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));

/** What a far port says: a fishing village's lines, or the harbor's ({ name, banner, found, wake, talk }). */
export const wordsOf = (I) => FAR_TEXT.villages[I?.village] || FAR_TEXT.harbor;
