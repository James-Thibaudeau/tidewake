// Restoring grandfather's ship (Phase 10.3): everything the shipwright says,
// the six stages' names and the pieces they need, the stage cards in his
// journal's voice, and the plaque where she lay. Kept apart from restore.js.
// Rules (as story-text.js): the grandparents and his ship are never named; the
// player is "you"; {captain} is the player's name. Plain ASCII apostrophes.

export const RESTORE = {
  title: "Grandfather's ship",
  giver: 'Shipwright',
  role: "Grandfather's ship",
  // the first dock at Port Haven after the epilogue
  offer: {
    eyebrow: 'The shipwright',
    title: "Grandfather's ship",
    name: 'Raise her and rebuild her',
    text: "\"I've been looking at her from the harbor wall for years. She's not as broken as she looks. Float her off that rock and I'll rebuild her on the slipway, a piece at a time. You'll see her grow every time you sail in.\"",
    main: "Let's bring her home",
  },
  // the stages, 1-6 (restore-rules.js STAGES): what the shipwright calls it, the piece it needs and where that waits
  stages: [
    null,
    { label: 'Raise her', did: 'Raised', ask: 'Barrels and a salvage crew to float her off the rock.' },
    { label: 'Mend the hull', did: 'Hull mended', piece: 'Oak heartwood', vault: 'the root gate', ask: 'New oak over her broken back, and the stern joined on.' },
    { label: 'A new keel', did: 'New keel', piece: 'Iron bolts', vault: 'the storm cave', ask: 'A new keel under her, so she sits up straight.' },
    { label: 'Step the mast', did: 'Masts stepped', piece: 'Her figurehead', vault: 'the tide shrine', ask: 'New masts and yards, and her old figurehead back on the bow.' },
    { label: 'Sails and rigging', did: 'Rigged', piece: 'Sailcloth', vault: 'the old forge', ask: 'Canvas, rope and her flag.' },
    { label: 'His cabin', did: 'Finished', piece: "His logbook's last page", vault: 'the ice cave', ask: 'His cabin put back as he kept it: the bunk, the chart table, his lamp.' },
  ],
  // the quest tracker and journal
  questTitle: "Grandfather's ship: {label}",
  questFetch: 'Bring the {piece} from {vault} on {place}.',
  questPay: "Pay the shipwright {gold} gold at Port Haven's slipway.",
  questDone: 'She is finished, and waiting on the slipway.',
  stageOf: 'Stage {n} of 6',
  targetFetch: 'Go ashore at {place}',
  targetPay: 'Pay the shipwright: Port Haven',
  // the piece, found at the landmark's vault
  found: 'Found it!',
  foundToast: "Bring it to Port Haven's shipwright",
  // the card at every shipwright
  card: {
    name: "Grandfather's ship",
    stat: "At Port Haven's slipway",
    onRock: 'On the rock past the point',
    done: 'Finished, and waiting on the slipway.',
    pay: 'Pay',
    elsewhere: "At Port Haven's slipway",
    needs: 'Needs the {piece}',
  },
  // after a stage, the next one
  nextToast: 'Next: {label}. The {piece} waits in {vault} on {place}.',
  nextToastGold: 'Next: {label}, at the shipwright.',
  needGold: "The shipwright needs {gold} gold for her next stage.",
  // the rocks where she lay, once she is raised
  site: "Where she lay",
  plaque: {
    prompt: 'Read the plaque',
    slow: 'Slow down to read the plaque',
    main: 'Onward',
    eyebrow: 'On the rock past the point',
    title: 'A brass plaque',
    name: 'Bolted to the rock',
    text: "\"Here an old captain ran aground a few hours from home. His ship was raised by his grandchild, {captain}, and is home again.\"",
  },
  // his journal's voice: one card a stage, read in the cabin once the shipwright is done
  // (art: the slipway at that stage, ui/icons.js STORY_ART ship1-ship6)
  cards: [
    null,
    { art: 'ship1', title: 'Off the rock', text: "Barrels under her, and the whole harbor on the ropes. She comes off the rock with a groan and is towed home to the slipway. In the cabin, a page of his log: \"Everyone says she is too old. So am I. We'll see which of us gives up first.\"" },
    { art: 'ship2', title: 'Her broken back', text: "New oak goes in over her broken back, and the stern is drawn up and joined on. His log: \"Mended her again today. Old wood takes new wood best when you don't rush it. Same as people.\"" },
    { art: 'ship3', title: 'A new keel', text: "A new keel is laid under her and bolted home, and she sits up straight for the first time in years. His log: \"A ship is only as honest as her keel. This one has never once lied to me.\"" },
    { art: 'ship4', title: 'Masts and figurehead', text: "Her new masts go up, and her old figurehead goes back on the bow, where it belongs. His log: \"She looks where I can't. In fog, in the dark, she always knows the way home before I do.\"" },
    { art: 'ship5', title: 'Canvas and rope', text: "Canvas bent on, every rope rove, and her flag at the masthead. His log: \"New sails today. She leaned into the first puff like a dog that has heard its name.\"" },
    { art: 'ship6', title: 'His cabin', text: "The cabin is put back as he kept it: the bunk, the chart table, his lamp. The last page of his log goes back in the drawer. It says: \"Turning for home tomorrow. Tell her to put the kettle on.\"" },
  ],
};
