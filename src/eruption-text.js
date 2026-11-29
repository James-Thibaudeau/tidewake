// Every line of the eruption (docs/feature-plan.md, Phase 13). So far only the omens at
// Saltmarsh Harbor: the harbor's talk about its mountain, and what is said when the
// ground rumbles. The call, the run, the beach and the refugees' quests come later.
// Pure: text only, so tools/check.mjs can load it in Node.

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
