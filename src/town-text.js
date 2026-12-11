// The words of a town on foot (Phase 22, docs/feature-plan.md, "Phase 22: A walk round the harbour").
// 22.2 has only the signs over the places and the prompts at their doors and at your ship: plain labels,
// the port screen's own tab names. The townsfolk's lines (docs/town-text.md, once approved) join them in 22.4.
// Pure: no three.js, no DOM.

/** Each place (ashore/town-level.js PLACE_TABS): its sign, and the prompt standing at its door. */
export const PLACE_TEXT = {
  shipwright: { sign: 'Shipwright', prompt: 'Visit the shipwright' },
  paint: { sign: 'Paint Yard', prompt: 'Visit the paint yard' },
  chandler: { sign: 'Stores', prompt: 'Visit the chandler' },
  board: { sign: 'Quest Board', prompt: 'Read the quest board' },
  tailor: { sign: 'Tailor', prompt: 'Visit the Tailor' },
  grandma: { sign: 'Grandma', prompt: "Visit Grandma's porch" },
};

/** The rest: the prompt on the pier beside your ship. (The port screen's "Back to the town" is in index.html.) */
export const TOWN_TEXT = {
  aboard: 'Go aboard',
};
