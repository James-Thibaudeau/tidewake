// The old crew's words (Phase 15.3): what Grandma says as she gives you their
// cards, what each of the six says when you find them, the favour they ask, the
// story about him the journals left out, the keepsake they give, and how they
// look (from the same wardrobe as everyone, like GRANDMA_PROFILE). The keys are
// crew-rules.js's ids. A first draft: nothing here is approved yet.
// Rules as for Grandma's: plain, short, four short sentences at most to a line,
// plain ASCII apostrophes. The grandparents and his ship are never named; the
// crew are. {captain} is your name; {island}, {dir} and {port} are filled by crew.js.

export const CREW_TEXT = {
  // the porch (ui/porch.js): the visit after the restoration opens
  cards: {
    did: 'Grandma takes a bundle of cards down from behind the clock.',
    says: "He had a crew, you know, six of them at the end. They still send me a card every midwinter. Take them. They'll be glad to see a face like his.",
    item: 'Six midwinter cards. Each one is marked on your chart.',
  },
  // the Quest Board at their port (ui/crew.js)
  board: { heading: 'His old crew', role: 'Sailed with him', ask: "I'll do it", asked: 'You said you would' },
  // the journal's page (Grandfather's Journals, after the letters)
  page: {
    title: 'The Crew',
    intro: 'Six people sailed with him at the end. Grandma gave you their cards.',
    lead: "Grandma's card says {where}.",
    asked: 'You found them, and said you would help.',
    count: '{n} of 6 found',
  },
  // the tracker, once a favour is ready to hand in
  back: 'Back to {name} at {port}',
  // a favour done: the toast
  joined: '{name} will come aboard his ship.',
};

/**
 * One for each of the crew. `name` and `role` head their card; `where` finishes Grandma's card
 * ("Grandma's card says ..."); `meet` is what they say when you find them, and `title` / `text`
 * their favour as a quest (`textKnown`: Ingrid's, when you've charted the island already);
 * `item` what you carry; `story` the cards they tell you when it is done; `keep` how they hand
 * you their keepsake; `after` the line on their card once you've helped, and `dive` (Chips's) what
 * they say after it once you own a diving helmet.
 */
export const CREW_LINES = {
  hattie: {
    name: 'Hattie', role: 'the cook', where: 'a soup stall by the bull ring at Brightwater',
    meet: "You've got his chin. Sit, eat. I'm out of peppers, and the good ones only grow on {island}. Fetch me a basket and I'll tell you about him.",
    title: 'Peppers for Hattie',
    text: "Hattie wants a basket of peppers from the top of {island}, {dir} of Brightwater. Bring it back to her stall.",
    item: 'Basket of peppers',
    story: [
      { title: 'Hattie, the cook', text: 'He called my biscuits apologies made of flour. He ate eleven a day, and never once said sorry for anything.' },
      { title: 'Hattie, the cook', text: "That note in a bottle, about the soup here not being as good as they say? That was him. He came back every year anyway." },
    ],
    keep: "She unties her apron and ties it on you. 'There. Now you're crew.'",
    after: 'Hattie ladles you a bowl before you can say no.',
  },
  bram: {
    name: 'Bram', role: 'the bosun', where: 'the great light at Northwatch',
    meet: "You'll be the grandchild. They say there's ice off the point this year, and my eyes won't reach it. Go and look for me, and come back up and tell me.",
    title: 'Ice for Bram',
    text: 'Bram wants to know if the ice is really out there. Look for an iceberg in the circle off Northwatch, then go back up to his light.',
    story: [
      { title: 'Bram, the bosun', text: "He'll have written that he steered us through that squall. I steered. He held on to the mast and sang. All night, and badly." },
      { title: 'Bram, the bosun', text: 'Every bosun has a whistle. Blow it when you need somebody. Somebody always comes.' },
    ],
    keep: 'He lifts the whistle off over his head and puts it round your neck.',
    after: 'Bram is polishing the great lamp. He nods to you like an old shipmate.',
  },
  wren: {
    name: 'Wren', role: 'the lookout', where: 'one of the mills above Windrest',
    meet: "Is that his face, or am I dreaming? The dolphins used to come round the point every spring. I can't see the water from the mill now. Are they still about?",
    title: 'Dolphins for Wren',
    text: 'Wren wants to know the dolphins still come. Look for them in the circle off Windrest, then go back up to her mill.',
    story: [
      { title: 'Wren, the lookout', text: "A new shore at dawn, every time. He always made me call it, then told everyone he'd seen it first. I let him. Lookouts know." },
    ],
    keep: "She pulls the knitted cap off her own head. 'Kept my ears warm at the masthead for twenty years. Yours now.'",
    after: "Wren waves from the mill's door, the sails turning over her head.",
  },
  chips: {
    name: 'Chips', role: 'the carpenter', where: 'the upturned hull at Driftwood Landing',
    meet: "Mind the step, it's a keel. Timber like his ship's isn't sold anymore, but there's an old trader on the bottom off the Landing full of it. Bring me up a plank.",
    title: 'Timber for Chips',
    text: 'Chips wants a plank of good old timber from a wreck off Driftwood Landing. Haul it up and take it back to the upturned hull.',
    item: 'Old ship timber',
    story: [
      { title: 'Chips, the carpenter', text: "After the squall the mast was cracked through. He sat up with me all night holding the lamp, asking 'can it be mended?' every ten minutes." },
      { title: 'Chips, the carpenter', text: "It could. Most things can. His ship, on the slipway at Port Haven? Tell the shipwright Chips says oak pegs." },
    ],
    keep: "Chips tucks a stub of pencil behind your ear. 'Measure twice. He never did.'",
    after: 'Chips is planing a plank of your timber, whistling.',
    // (docs/dive-text.md, line 38; approved 2026-12-23)
    dive: "A helmet! Mind you, I spent a year in one of those. Talk to the fish. They're better company than most carpenters.",
  },
  ingrid: {
    name: 'Ingrid', role: 'the navigator', where: "the longhall's fire at Frostharbor",
    meet: "Sit by the fire, your hands are blue. There's an island at the top of my old charts with nothing written on it. Put {island} on yours, and I'll ink it in.",
    title: 'A chart for Ingrid',
    text: 'Ingrid wants {island}, far to the north, on a proper chart. Sail close enough to chart it, then take it back to her at Frostharbor.',
    textKnown: "Ingrid wants {island} inked in, and it's already on your chart. Take it to her by the fire at Frostharbor.",
    story: [
      { title: 'Ingrid, the navigator', text: "I was below with the charts when he came down off that summit. He said one word. 'Home.' We never sailed so fast, before or since." },
    ],
    keep: "She gives you her brass dividers on a cord. 'For walking off the miles. He never could do it without me.'",
    after: 'Ingrid is inking a chart by the fire. Your island is on it.',
  },
  pip: {
    name: 'Pip', role: 'the cabin hand', where: 'the harbor office at Coralgate',
    meet: "I was his cabin hand, twelve years old. I've meant to visit her for forty years and never had the nerve. Would you take her this? Don't open it.",
    title: 'A parcel for Grandma',
    text: "Take Pip's parcel to Grandma at Port Haven. Pip says not to open it.",
    item: "Pip's parcel",
    story: [
      { title: 'A note in the parcel', text: "He let me steer once, in a flat calm. Then he told the whole port I'd brought us through a gale. I've been a harbormaster thirty years on that. Pip." },
    ],
    keep: "There's a neckerchief in the parcel too, labelled 'For whoever brings this.'",
    after: "Pip spots you from the harbor office. 'Did she like it? Don't tell me. Tell me.'",
  },
};

// How the crew look: old now, and each in their keepsake. Same wardrobe as everyone (cosmetics.js).
const look = (o) => ({
  skin: 's3', head: 'oval', eyes: { color: 'brown', shape: 'round' }, hair: { style: 'curly', color: 'silver' },
  face: { blush: true, freckles: false }, hat: { style: 'none', color: 'cream' }, top: { style: 'sailor', color: 'navy', shirt: 'cream' },
  bottom: { style: 'trousers', color: 'charcoal' }, boots: { style: 'chunky', color: 'leather' }, neck: { style: 'none', color: 'cream' },
  extra: { style: 'none', color: 'tan' }, ...o,
});
export const CREW_PROFILES = {
  hattie: look({ name: 'Hattie', skin: 's4', head: 'round', hair: { style: 'buns', color: 'silver' }, top: { style: 'sailor', color: 'crimson', shirt: 'white' },
    bottom: { style: 'skirt', color: 'navy' }, neck: { style: 'neckerchief', color: 'mustard' }, extra: { style: 'apron', color: 'white' } }),
  bram: look({ name: 'Bram', skin: 's2', head: 'square', eyes: { color: 'blue', shape: 'sleepy' }, hair: { style: 'buzz', color: 'platinum' },
    top: { style: 'coat', color: 'navy', shirt: 'cream' }, boots: { style: 'tall', color: 'leather' }, neck: { style: 'whistle', color: 'cream' } }),
  wren: look({ name: 'Wren', skin: 's6', head: 'heart', eyes: { color: 'hazel', shape: 'sharp' }, hair: { style: 'bob', color: 'silver' },
    hat: { style: 'lookout', color: 'crimson' }, top: { style: 'jumper', color: 'sky', shirt: 'cream' }, bottom: { style: 'cargo', color: 'khaki' } }),
  chips: look({ name: 'Chips', skin: 's5', head: 'square', eyes: { color: 'green', shape: 'round' }, hair: { style: 'spiky', color: 'silver' },
    hat: { style: 'pencil', color: 'cream' }, top: { style: 'vest', color: 'tan', shirt: 'sky' }, bottom: { style: 'cargo', color: 'leather' }, extra: { style: 'satchel', color: 'leather' } }),
  ingrid: look({ name: 'Ingrid', skin: 's1', head: 'long', eyes: { color: 'grey', shape: 'sharp' }, hair: { style: 'ponytail', color: 'platinum' },
    top: { style: 'coat', color: 'teal', shirt: 'white' }, boots: { style: 'tall', color: 'charcoal' }, neck: { style: 'scarf', color: 'cream' }, extra: { style: 'dividers', color: 'tan' } }),
  pip: look({ name: 'Pip', skin: 's7', head: 'soft', eyes: { color: 'amber', shape: 'round' }, hair: { style: 'curly', color: 'black' },
    hat: { style: 'captain', color: 'navy' }, top: { style: 'sailor', color: 'white', shirt: 'navy' }, bottom: { style: 'shorts', color: 'navy' }, neck: { style: 'spotted', color: 'crimson' } }),
};
