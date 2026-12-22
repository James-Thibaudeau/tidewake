// The words for the castaways (Phase 16.2): the prompts and toasts at the
// sandbar, the quest line while you carry somebody home, and each castaway's
// card when you dock at their port. The rules are castaways.js; the sandbar is
// sea-castaway.js; the game's side is rescue.js. Plain text, no logic, so
// tools/check.mjs can read it in Node. (The log's card and the cue are
// SIGHTINGS.castaway in story-text.js, beside the other sightings.)
// `home` is what each says once in their home port's town after you've carried them home (Phase 22;
// docs/town-text.md section 5, approved 2026-12-22), and `at` who says it, where that isn't `name`.
//
// {port} is the castaway's home port, {gold} what they pay, {captain} you.

export const CASTAWAY_TEXT = {
  prompt: 'Take them aboard',
  slow: 'Slow down to take them aboard',
  aground: 'You run up onto the sand. No harm done.',
  picked: 'A fishing boat has picked up the castaway.',
  hermitPicked: 'A fishing boat takes the hermit off the sandbar. He complains the whole way.',
  sinking: 'The tide comes in over the sandbar.',
  // the quest, while somebody is aboard (rescue.js)
  quest: { title: 'Carry them home', label: 'Aboard', text: 'Take {who} home to {port}.', status: '{who} to {port}', added: '{who} is aboard. Take them home to {port}.' },
  letter: { title: 'Deliver the letter', label: 'A letter', text: "Take the hermit's letter to his sister at {port}.", status: 'The letter to {port}', added: 'The hermit stays put. You have his letter for {port}.' },
  eyebrow: 'Home again',
  gold: 'For the lift.',
  wear: 'Find it in the Tailor\'s wardrobe.',
  buoy: { title: 'Five rescued', name: 'Cork lifebuoy', text: 'The harbor at {port} has painted you a lifebuoy for your mainsail. Ask for it at the paint yard.' },
  // who they are: `name` on the quest and the chart; `aboard` while you carry them; `thanks` at their port
  who: {
    birdwatcher: {
      name: 'the birdwatcher',
      met: 'A birdwatcher! She rowed out to count terns, and the tide took her boat. "Twelve terns. Worth it."',
      done: 'The birdwatcher is home',
      thanks: 'She shakes your hand for a long time, and writes your ship down in her notebook, under "Birds, large, white".',
      home: ["My rescuer! You're in the notebook. Page four, under 'Birds, large, white'. I've underlined it."],
    },
    goat: {
      name: 'the goat',
      met: 'A goat. She swims out every summer. Nobody knows why. She is already climbing aboard.',
      done: 'The goat is home',
      thanks: 'She jumps onto the quay without looking back. Her owner pays you, and apologises for the rope she ate.',
      home: ["The goat looks at you for a long time, chewing. You decide it's a thank you."],
    },
    newlyweds: {
      name: 'the newlyweds',
      met: 'Two newlyweds. Their borrowed dinghy sank under them. They are still very happy.',
      done: 'The newlyweds are home',
      thanks: 'They invite you to the party. They also ask how to tell the owner about the dinghy.',
      home: ["It's them! Come to the party, there's always a party.", "We bought the owner a new dinghy. Well, a new oar. It's a start."],
    },
    mapmaker: {
      name: 'the mapmaker',
      met: 'A mapmaker, measuring the sandbar. "Thirty-one paces long. It was forty this morning."',
      done: 'The mapmaker is home',
      thanks: 'He gives you the drawing of the sandbar. It is already wrong, he says. That\'s the sea for you.',
      home: ["The sandbar's gone, you know. Washed away. My drawing is the only proof it was there."],
    },
    fisherman: {
      name: 'the fisherman',
      met: 'A fisherman. His skiff slipped its knot while he slept.',
      done: 'The fisherman is home',
      thanks: 'He has a long look at your knots, nods, and gives you his cap.',
      gift: "The fisherman's cap",
      home: ['Still tying them the way I showed you? Good knots. Good.'],
    },
    hermit: {
      name: 'the hermit',
      met: 'A hermit. He does not want rescuing at all, thank you. He gives you a letter instead: "Tell my sister I\'m fine, and I\'m not coming to her wedding."',
      done: 'The letter is delivered',
      thanks: 'His sister reads it twice and laughs. "He says that every time. He always comes."',
      at: "the hermit's sister",
      home: ['He came to the wedding! Late, sandy, complaining. Thank you for the letter.'],
    },
    fisher: {
      name: 'a fisherman',
      met: 'A fisherman who needs a lift. It happens more than you would think.',
      done: 'The fisherman is home',
      thanks: 'He buys you a drink at the quay, and tells you which sandbars to look out for.',
      home: ['Ha! The sandbar captain. Drinks are on me, if I ever have any money.'],
    },
  },
};
