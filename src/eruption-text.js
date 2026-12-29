// Every line of the eruption (docs/feature-plan.md, Phase 13) except what Sable says,
// which is in rival-text.js (EVACUATION). Approved by the user on 2026-11-30
// (docs/eruption-text.md). The omens, the call, the run, the rescue, the beach and the
// town afterwards are in use (13.1, 13.2); the refugees' five quests wait for 13.3.
// Blanks: {captain} the player's name; {you}, {sable}, {safe}, {of}, {aboard}, {trip},
// {trips}, {hull} numbers; {dir} a compass word; {n} a count. Pure: text only, so
// tools/check.mjs can load it in Node. Plain ASCII apostrophes; the grandparents are
// never named.

export const OMENS = {
  eyebrow: 'Harbor talk',
  // one a day, in turn: nobody at Saltmarsh thinks any of it is worth worrying about
  talk: [
    { title: 'Warm springs', text: 'The spring behind the chandlery has run warm since midsummer. Half the town does its washing there now. Nobody is complaining.' },
    { title: 'The well', text: 'The well by the market tastes of matches again. The harbormaster says it does that some years, and to boil it.' },
    { title: 'The goats', text: 'The goats will not graze the top of the mountain any more. They come down at dusk on their own and stand about in the lanes, looking at it.' },
  ],
  // a toast, each time the ground rumbles while you are docked there
  rumble: [
    'A low rumble, somewhere under the harbor. The cups on the chandler\'s shelf ring, and stop.',
    'The pier shivers under your feet. Nobody on it looks up.',
    'A long, low rumble from the mountain. "It does that," says the harbormaster.',
  ],
};

// The names the two islands go by once it is over, and what the town calls its old
// mountain.
export const NAMES = {
  old: 'Old Saltmarsh',
  new: 'New Saltmarsh',
  sister: "Cinderhorn's little sister",
};

// The call: a boom over the horizon, smoke, the bell. At sea it is a banner; docked at
// another port it is a story card, then the top card on the Quest Board. No clock.
export const CALL = {
  boom: 'A deep boom rolls in from over the horizon.',
  banner: ['Smoke over Saltmarsh!', 'A column of smoke, far to the {dir}'],
  bell: 'Faint across the water: a bell, ringing and ringing.',
  // docked somewhere else when it happens
  card: {
    title: 'Smoke over Saltmarsh',
    text: 'The pier goes quiet. Far to the {dir}, a column of smoke is climbing where there was only sky this morning. "That\'s Saltmarsh," somebody says. "That\'s their mountain."',
  },
  step: {
    title: 'Smoke over Saltmarsh',
    text: 'The mountain behind Saltmarsh Harbor is smoking. Sail there and see what can be done.',
  },
  board: {
    eyebrow: 'Urgent',
    title: 'Smoke over Saltmarsh',
    text: 'The mountain behind Saltmarsh Harbor has woken up. The town has more people than boats. Any ship that can carry passengers is asked to go.',
    button: 'Track it',
  },
  // the only line about waiting: nothing is lost by finishing what you were doing first
  still: 'Saltmarsh\'s mountain is still smoking.',
};

// The run: three trips from Saltmarsh's dock to the fishing jetty on Saffron Reach.
export const RUN = {
  title: 'The mountain wakes',
  // the race panel (ui.setRace): title and line, and what is aboard while loaded
  panel: {
    title: 'Trip {trip} of {trips}',
    line: 'Safe ashore: {safe} of {of}. You {you}, Sable {sable}.',
    aboard: 'Aboard: {aboard}',
  },
  // hold the prompt alongside, under 6 kn
  prompts: {
    board: 'Take townsfolk aboard',
    land: 'Put them ashore',
    boarding: 'Taking townsfolk aboard...',
    landing: 'Putting them ashore...',
    tooFast: 'Slow down to come alongside',
  },
  boarded: '{aboard} townsfolk aboard. Make for the jetty on Saffron Reach!',
  landed: '{aboard} more safe ashore.',
  loaded: 'Loaded: your ship is slower, and turns wide',
  // the quest tracker, through the run
  steps: {
    board: { title: 'The mountain wakes', text: 'Come alongside Saltmarsh\'s dock and take the townsfolk aboard.' },
    cross: { title: 'The mountain wakes', text: 'Carry them across the channel to the fishing jetty on Saffron Reach.' },
    back: { title: 'The mountain wakes', text: 'Go back for more. The Redwing is doing the same.' },
    last: { title: 'The mountain wakes', text: 'The last of the town is on its way. Get them to the jetty.' },
  },
  // a banner as each trip starts: the mountain getting worse
  trips: [
    null,
    ['The mountain is throwing fire', 'Watch the water for glowing rings'],
    ['Lava on the mountainside', 'The edge of the town is alight'],
    ['The summit has gone', 'Ash is falling. Day turns to dusk.'],
  ],
  // fireballs: the first one you see, then what a hit or a near miss did
  fireTip: 'A glowing ring on the water is where a fireball will land. Turn, reef or let the sails out to be somewhere else.',
  hit: 'Hit! Fire on deck.',
  near: 'Near miss!',
  fireOut: 'The fire on deck is out.',
  // the great wave, on the last loaded crossing
  slide: ['The mountainside is falling into the sea!', 'A great wave is coming'],
  mast: 'A fireball clips the Redwing\'s mainmast. She sails on.',
  // on the last trip, as the harbormaster leaves the bell
  bellStops: 'Behind you, the bell stops ringing.',
  lastOut: 'The Redwing is the last ship out of the ash.',
  // the town's fishermen, when you put people ashore and the hull is low
  patch: 'The fishermen patch your hull up to {hull}%. It will do for one more crossing.',
  // loading a voyage saved mid-run
  resume: 'Saltmarsh is still burning. Trip {trip} of {trips}.',
};

// If the hull runs out mid-run: no wreck. The screen fades, everybody is pulled out of
// the water, and you come to at the jetty on Saffron Reach. Your passengers count as
// Sable's, and the trip is sailed again. {hull} is the patched hull.
export const RESCUE = {
  fade: 'The ship goes over. Then cold water, and smoke, and somebody shouting your name.',
  // who pulled you out: the Redwing if she was near, a fishing boat if not
  redwing: 'Strong hands haul you over a red rail. Sable has a boathook in one hand and a townsman in the other.',
  fishing: 'A fishing boat comes out of the smoke. Its crew pull you in, and your passengers after you.',
  wake: 'You come to on the jetty at Saffron Reach, wrapped in a sail. Everyone who was aboard is ashore and counted.',
  patched: 'The fishermen have patched your ship to {hull}%. Your passengers went with Sable. Go back for the next ones.',
  nothingLost: 'No gold or cargo was lost.',
};

// On the beach at Saffron Reach, afterwards: a story card, then the town's thanks.
// art: one of STORY_ART in ui/icons.js (`beach`, drawn for 13.2: the beach with the
// mountain burning across the water, for `first`). `tally` picks one deck by who carried more:
// `even` (each carried a full share), `sable` (Sable carried yours after you went
// down), `you` (only if the rules ever let you carry more than half). `rival` and
// `friend` are the last card, by whether you were friends before the mountain woke.
export const BEACH = {
  title: 'The mountain wakes',
  first: [
    { art: 'beach', title: 'Safe ashore',
      text: 'The whole town is on the beach at Saffron Reach, sitting on bundles, counting each other. Across the water the mountain burns, and the ash comes down on the sea like snow.' },
  ],
  tally: {
    even: [
      { art: 'redwing',
        text: 'Sable walks up the beach, black with soot, reading from the back of a chart. "All of them. Every last one. {you} on yours, {sable} on mine." A pause. "Dead level. Grandmother would have hated that."' },
    ],
    sable: [
      { art: 'redwing',
        text: 'Sable walks up the beach, black with soot, reading from the back of a chart. "All of them. Every last one. {sable} on mine, {you} on yours." A pause. "I am not counting the ones I fished out of the water as a win. Much."' },
    ],
    you: [
      { art: 'redwing',
        text: 'Sable walks up the beach, black with soot, reading from the back of a chart. "All of them. Every last one. {you} on yours, {sable} on mine." A long pause. "Fine. You carried more. Write it down, because I won\'t say it twice."' },
    ],
  },
  rival: [
    { art: 'sunset',
      text: "\"Everyone sails away from smoke,\" Sable says, sitting down in the sand. \"I've always sailed toward it. Don't ask me why. There's no prize for it.\" They look at you sideways. \"You came too, though.\"" },
  ],
  friend: [
    { art: 'sunset',
      text: "Sable sits down in the sand next to you. \"Grandmother always turned toward smoke. I used to think it was showing off.\" They wipe their face and make it worse. \"I'm glad it was you out there, {captain}.\"" },
  ],
  // the town's thanks: the hull, free, and a keepsake to wear. No gold: nobody has any.
  repair: 'Hull repaired: the town\'s thanks',
  keepsake: {
    name: 'Ash-grey neckerchief',
    text: 'The town\'s sailmaker cut it from a sail that came through the ash. Find it in the Tailor\'s wardrobe.',
  },
};

// The town afterwards: what is said at New Saltmarsh, and the landing line for the old
// island before the tempered chain.
export const AFTER = {
  eyebrow: 'Harbor talk',
  // one a day, in turn, of those that are true: `from` and `until` count the refugees' quests done (eruption-rules.js talkNow)
  talk: [
    { title: 'The camp', until: 2, text: 'Everyone is sleeping under sailcloth for now. The children think it is the best thing that has ever happened.' },
    { title: 'The old mountain', text: 'They call it Cinderhorn\'s little sister now. Nobody calls it "our mountain" any more.' },
    { title: 'The bell posts', until: 1, text: 'Four posts stand at the top of the beach, where the bell tower will go. Nobody builds anything inside them.' },
    { title: 'The tower', from: 2, until: 4, text: 'The tower is going up inside the four posts. Everybody in town has carried a stone to it, and some of them say which one.' },
    { title: 'Three roofs', from: 3, text: 'The first three houses have roofs. The doors stand open all day, so that everybody can have a turn at being indoors.' },
    { title: 'The bell', from: 5, text: 'The bell rings at dusk. Boats with no business here have started coming in at dusk.' },
  ],
  tooHot: 'Still too hot to land. The shipwright may know a way.',
  bell: 'The bell of New Saltmarsh rings you in.',
};

// The refugees' five quests (13.3), on New Saltmarsh's Quest Board under their own
// heading, one at a time. Each: who asks (a role, not a name), the title and the board's
// text, the item as the hold names it, the tracker, and the card when it is handed in.
// `floats` is five crates fished out of the channel; the rest are carried down from Old
// Saltmarsh, each from further up.
export const REFUGEES = {
  heading: 'Saltmarsh, left behind',
  quests: [
    {
      id: 'floats', giver: 'The quartermaster',
      title: 'What floats',
      text: 'When the town went, so did a lot of crates. Some of them float. Fish out what you can find in the channel. Anything helps.',
      item: 'Saltmarsh crate',
      prompt: 'Fish out the crate',
      status: 'Crates: {n} of 5',
      done: 'Lamp oil, salt fish, a whole crate of spoons. "Spoons," says the quartermaster. "Well. We\'ll eat properly, anyway."',
    },
    {
      id: 'seeds', giver: 'The gardener',
      title: 'The seed box',
      text: 'I kept every seed from every year in a tin box under the stairs. The house is in the first row above the old dock. If the box is still there, we can have gardens by spring.',
      item: 'Seed box',
      status: 'Bring the seed box to New Saltmarsh',
      done: 'The gardener shakes the box, and it rattles. They sit down right there on the quay. By evening there are rows dug behind the camp.',
    },
    {
      id: 'charts', giver: 'The harbormaster',
      title: "The harbormaster's charts",
      text: 'Thirty years of soundings, in a chest in the harbor office. The office is on the far side of the lava. I would go myself, but they took my boots off me.',
      item: "Harbormaster's charts",
      status: 'Bring the charts to New Saltmarsh',
      done: 'The harbormaster unrolls them on a barrel, weighting the corners with stones. "There. An island nobody else has. Copy it onto yours, {captain}. It\'s the least I owe you."',
    },
    {
      id: 'tools', giver: 'The shipwright',
      title: "The shipwright's tools",
      text: 'My tools are still in the yard, along the old shore, where the rock breaks up under you. I can\'t build a town with borrowed hammers.',
      item: "Shipwright's tools",
      status: 'Bring the tools to New Saltmarsh',
      done: 'The shipwright opens the roll and counts every chisel twice. "All here." Then, gruffly: "I\'ve mixed a paint from the ash. It\'s yours, if you want it."',
      paint: 'A new paint at the paint yard: cinder black.',
    },
    {
      id: 'bell', giver: 'The harbormaster',
      title: 'The bell',
      text: 'The bell is still up there, in what is left of the tower, near the top. I rang it until they carried me off. The town is too quiet without it.',
      item: 'The bell of Saltmarsh',
      status: 'Bring the bell to New Saltmarsh',
      done: 'They hang it in the new tower that same evening, scaffolding and all. The harbormaster rings it once, then again, and the whole camp stops to listen. Saltmarsh has its voice back.',
    },
  ],
  lost: 'The {item} washed back up on Old Saltmarsh.',
  // the small lines round them (13.3a; docs/eruption-text.md lists them as added)
  accept: 'Accept',
  slow: 'Slow down to fish out the crate',
  back: 'Bring the crates to New Saltmarsh',
  charted: 'The charts show {island}. It is on your chart now.',
};
