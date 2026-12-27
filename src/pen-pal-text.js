// The pen pal's words (Phase 16.3): the card on the Quest Board, what you can
// tell them and how your letter says it, Ollie's answers and their six letters,
// the meeting at Lanternfall and the drawing. A first draft, for review.
// The rules are pen-pal-rules.js; the game's side pen-pal.js. The text never
// needs a pronoun for Ollie. {about} and {n} are filled in.

export const PEN_PAL = {
  name: 'Ollie',
  // the first note, the one in the bottle (story-text.js BOTTLES.notes[0] is the same words)
  added: 'You could write back. Any Quest Board will do.',

  // the Quest Board, at any port
  board: {
    giver: 'Lanternfall',
    role: 'A note in a bottle',
    title: 'Write back to Lanternfall',
    text: 'The note in the bottle asked you to write back. What will you tell them?',
    pick: 'Tell them about {about}',
    ready: 'Your letter',
    readyText: 'Rolled up in a bottle with a good cork. It goes over the side when you set sail.',
    wrote: 'Letter written',
  },
  // at sea
  thrown: 'Over the side it goes. Off you go, bottle.',
  // the answer
  eyebrow: 'A bottle from Lanternfall',
  title: 'A letter back',
  sign: 'From {sign}',

  // what you can tell them: your newest news (home-news.js keys, grouped by topicOf in
  // pen-pal-rules.js), or something from SPARE. `wrote` is the first line of your letter;
  // `answer` is the first line of theirs (no answer: `anything`).
  topics: {
    journal: { about: "grandfather's journals", wrote: "I have been finding my grandfather's old journals, one island at a time.", answer: 'My grandad keeps a journal too. It is mostly about his tomatoes.' },
    wreck: { about: 'the wreck', wrote: 'I ran my boat onto the rocks and had to start again from the jetty.', answer: 'Did you get wet? I would be very wet. Mum would be cross.' },
    dolphins: { about: 'the dolphins', wrote: 'Dolphins swam at my bow today, and jumped, all of them at once.', answer: 'DOLPHINS. Did they say anything? I would say hello.' },
    whale: { about: 'the whale', wrote: 'I saw a whale. She came up right beside the boat and breathed out.', answer: 'A WHALE. How big. Bigger than a house? Bigger than two houses? I have drawn it. I have run out of paper.' },
    turtles: { about: 'the turtles', wrote: 'I saw sea turtles in the shallows, swimming as slow as clouds.', answer: 'I have a turtle. It is a stone. It is called Gerald.' },
    bottle: { about: 'the other bottles', wrote: 'I have found other bottles too. Yours is the best one.', answer: 'Who else writes to you? I do not mind. Mine is the best one.' },
    bloom: { about: 'the glowing sea', wrote: 'One night the whole sea glowed blue wherever my boat went.', answer: 'I put my hand in the sea at night. It did not glow. I will try again.' },
    sable: { about: 'Sable', wrote: 'There is a captain called Sable with a red ship, who races me everywhere.', answer: 'Is Sable a pirate? Win the next race. I will cheer from here.' },
    kraken: { about: 'the kraken', wrote: 'Something huge with arms came up out of the Deep, and Sable towed me out.', answer: 'I checked under my bed. There is no kraken. There is a sock.' },
    grove: { about: 'the Elder Grove', wrote: 'I climbed a tree as big as a hill, all the way to the top.', answer: 'I climbed our apple tree. Not to the top. To the bit with the bird.' },
    arch: { about: 'the arch', wrote: 'There is an island with a stone arch you can sail right under, and crabs live upside down on it.', answer: 'I would sail under it ten times. Do the crabs fall off? I would catch them.' },
    temple: { about: 'the sunken temple', wrote: 'I found an old temple half under the sea, with steps going down into the water.', answer: 'Was there treasure? There is always treasure. Or a ghost. Or both.' },
    eruption: { about: 'the mountain', wrote: 'A mountain blew up near Saltmarsh, and I helped carry everyone away.', answer: 'A mountain BLEW UP. I told my whole class. Nobody believed me except Pip.' },
    waterspout: { about: 'the waterspout', wrote: 'I saw a waterspout in a storm, like a rope from the sea to the sky.', answer: 'Could you climb it? I would not. Maybe a little bit.' },
    cinderhorn: { about: 'the volcano', wrote: 'I climbed down inside a volcano and out again. The steam threw me up in the air.', answer: 'Was it hot? Hotter than soup? I do not like soup when it is too hot.' },
    iceberg: { about: 'the iceberg', wrote: 'I passed an iceberg as big as a church, all blue inside.', answer: 'Did you lick it? I would lick it.' },
    aurora: { about: 'the northern lights', wrote: 'In the north the sky went green and purple and moved like curtains.', answer: 'I made the sky green with my crayons. Mum says it is very good.' },
    rogue: { about: 'the giant wave', wrote: 'A wave as tall as a house came out of nowhere and nearly knocked me flat.', answer: 'I jumped a wave at the beach. It was not as tall as a house. It was as tall as a dog.' },
    frostspire: { about: 'the ice mountain', wrote: 'I climbed a mountain of ice and slid all the way down on my back.', answer: 'SLID. All the way down. I would do that every day.' },
    ghostShip: { about: 'the ghost ship', wrote: 'I have seen a ghost ship at night, pale and glowing, with nobody aboard.', answer: 'I am not scared. I am a bit scared. Was it a nice ghost?' },
    hull: { about: 'my ship', wrote: 'My ship has a new hull, thick as a wall. She is the biggest she has ever been.', answer: 'Is there room for me? I am quite small. I would not take up much.' },
    ship: { about: "grandfather's ship", wrote: "We are putting my grandfather's old ship back together, plank by plank.", answer: 'Can I help? I am good at holding things.' },
    flowers: { about: 'my flowers', wrote: 'I pick a flower on every island I land on, and my grandma presses them flat in a book.', answer: 'Can you pick a yellow one for me? Yellow is my best colour. Press it in a letter.' },
    crew: { about: "grandfather's old crew", wrote: 'I have been finding the people who sailed with my grandfather. They each have a story about him.', answer: 'Are any of them pirates? Ask them. Ask them for me.' },
    finale: { about: 'the fireworks', wrote: 'I set off a whole show of fireworks over the sea, forty of them.', answer: 'Were they loud? I like loud ones. Mum likes the quiet ones.' },
    moon: { about: 'Moon Island', wrote: 'There is an island shaped like the moon, and I mean to land on it.' },
    // (the Yeti, Phase 20.5: a first draft, not in docs/yeti-text.md's approved set)
    yeti: { about: 'the Yeti', wrote: 'I untied a Yeti from a net on a hill. He threw snowballs at me the whole time, and then he said thank you.', answer: 'A YETI. Is he soft? I would hug him. After the snowballs.' },
    // (diving, Phase 23.8: working lines, docs/dive-text.md section 8)
    dive: { about: 'the sea floor', wrote: 'I walked on the bottom of the sea in a copper helmet, with a long hose for the air.', answer: 'I walked on the bottom of the bath. Did your socks get wet?' },
    deep: { about: 'what looked back', wrote: 'At the very edge of the Deep, something far down opened one eye and looked at me.', answer: 'Did you wave? It is polite to wave.' },
    // (past the edge of the chart, Phase 24.8: working lines, docs/far-sea-text.md section 13)
    edge: { about: 'the edge of the chart', wrote: 'I sailed right off the edge of the chart. There is more sea there, and more islands.', answer: 'I went to the edge of our garden. There is a fence. I looked over it.' },
    hisCairn: { about: "grandfather's cairn", wrote: 'I found a pile of stones my grandfather left, further out than any chart goes, with a page under it.', answer: 'I made a pile of stones too. I put a biscuit under it. The biscuit is gone.' },
    names: { about: 'the islands I named', wrote: 'There are islands out there with no names, so I have been giving them some.', answer: 'Can one be called Ollie? If that is taken, Gerald.' },
    russet: { about: 'the red islands', wrote: 'There are islands where every tree is red and gold, as if somebody had lit them.', answer: 'I have a red crayon and a gold one. I know what I am doing tomorrow.' },
    stores: { about: 'running out of food', wrote: 'We ran out of food past the edge of the chart, and the crew turned the ship for home.', answer: 'Next time take jam. Jam lasts for ever. I have checked.' },
    springs: { about: 'the hot springs', wrote: 'There is a village in the snow with hot pools you can sit in. Only your head gets cold.', answer: 'Mum says that is called a bath.' },
    lamps: { about: 'the tall light', wrote: 'There is a light at Lionhead five roofs high, with a lamp under every roof, and a cat.', answer: 'What is the cat called? Please find out.' },
    farHarbor: { about: "Sable's harbor", wrote: 'Past the edge of the chart there is a town where Sable grew up. The whole town came out to look at us.', answer: 'Was Sable small once? How small? Smaller than me?' },
    hillHouse: { about: 'the house on the hill', wrote: 'I bought back a house for a friend. It was their grandmother\'s, and there is a lamp in the window again.', answer: 'I would like to buy my friend a house. How many coins is a house?' },
    castaway: { about: 'the castaway', wrote: 'I found somebody stuck on a sandbar and took them home.', answer: 'That was kind. If I am ever stuck on a sandbar, come and get me.' },
    // (SPARE: there to tell when there is little news)
    gulls: { about: 'the gulls', wrote: 'A gull follows my boat everywhere and steals my lunch.', answer: 'Give it a name. I would call it Steve.' },
    stars: { about: 'the stars', wrote: 'At sea there are more stars than I can count, so I have stopped counting.', answer: 'I counted to a hundred and eleven. Then I fell asleep.' },
    rain: { about: 'the rain', wrote: 'It rained all week. Even the fish looked fed up.', answer: 'It rained here too. Maybe it was the same rain.' },
  },
  // Ollie's first line when nothing above fits
  anything: 'That is the best thing I have heard all week. I have drawn it.',

  // the second line of your letter, by how many answers you have had: it answers what they asked last
  replies: [
    'You asked how I would write back. Like this, it turns out.',
    'You asked how the bottles find me. I do not know. I think it is because you ask them nicely.',
    'A boat costs a lot of coins. Keep the button. Every boat needs a button.',
    'I can swim. Six strokes is a good start. Keep going.',
    'It is a little bit scary at night, and mostly wonderful. The stars help.',
    'At night the sea is dark and full of stars, and the fish keep their own hours.',
  ],
  // Ollie's six letters: each one's own news, and something new to ask. The sixth asks you to come.
  letters: [
    'Mum says bottles cannot find people. I asked mine very nicely. How did it find you?',
    'I am saving up for a boat. I have four coins and a button. How many coins is a boat?',
    'I am learning to swim. I can do six strokes, and then I sink a bit. Can you swim?',
    'I can do twenty strokes now. Is it scary to sail at night?',
    'I have six coins and the button. What is the sea like at night? Do the fish go to sleep?',
    'Mum says I can come to the harbor and see your ship if you come at night. I will be at the top of the lantern stair, with a lantern.',
  ],
  // how each letter is signed
  signs: ['Ollie (7)', 'Ollie (7)', 'Ollie (7)', 'Ollie (8). I had a birthday.', 'Ollie (8)', 'Ollie (8)'],

  // the meeting at Lanternfall
  quest: {
    title: 'Ollie at Lanternfall',
    text: 'Ollie wants to see your ship. Dock at Lanternfall after dark, and look up the lantern stair.',
    label: 'Letters in bottles',
    status: 'Dock at Lanternfall after dark',
  },
  notYet: 'Ollie said to come at night. Come back after dark.',
  cards: [
    { art: 'lanternStair', title: 'At the top of the lantern stair', text: 'Somebody small is waving a lantern from the top of the stair, both arms, as if you might miss them. In the window behind them, on a shelf, is every bottle you ever threw.' },
    { art: 'lanternStair', text: '"You came! Your ship is bigger than I drew it. I drew it anyway. It is for you. The blue is the sea, and the yellow is you."' },
  ],
  reward: {
    eyebrow: 'From Ollie, at Lanternfall',
    title: "Ollie's drawing",
    name: "Ollie's drawing",
    text: 'Your ship in crayon, with a sun that is bigger than the ship. The paint yard can make a flag of it.',
    main: 'Thank you, Ollie',
  },
  // the Sightings log
  card: {
    invited: 'Ollie is waiting at Lanternfall. Go at night.',
    met: 'You met Ollie at the top of the lantern stair.',
  },
};
