// The parts the world's islands are named from (world.js rolls them; Phase 24's suggestions
// for a far island's name are made from them too, far-rules.js). A name is a prefix and a
// suffix that fits the island's size. Pure: no three.js and no DOM.

export const PREFIX = ['Gull', 'Coral', 'Ember', 'Whale', 'Mist', 'Thorn', 'Kelp', 'Sable', 'Amber', 'Moss',
  'Drift', 'Shell', 'Pebble', 'Storm', 'Sun', 'Moon', 'Star', 'Otter', 'Heron', 'Crab', 'Pelican',
  'Turtle', 'Barnacle', 'Willow', 'Juniper', 'Saffron', 'Cobalt', 'Copper', 'Hollow', 'Tangle',
  'Breaker', 'Squall', 'Brine', 'Lark', 'Puffin', 'Marlin', 'Wren', 'Cinder', 'Glimmer', 'Echo',
  'Halcyon', 'Bramble', 'Fern', 'Cedar', 'Seal', 'Minnow', 'Clam', 'Kestrel', 'Tern', 'Dune',
  'Lagoon', 'Spindle', 'Whisper', 'Rook', 'Ivy', 'Cockle', 'Orca', 'Nautilus', 'Sprat', 'Flint',
  'Saltire', 'Bluff', 'Pumice', 'Briar', 'Hazel', 'Rowan', 'Thistle', 'Gannet', 'Plover', 'Skua'];
export const SUFFIX_S = ['Rock', 'Cay', 'Key', 'Islet', 'Skerry', 'Rest'];
export const SUFFIX_M = ['Isle', 'Island', 'Atoll', 'Point', 'Reach', 'Cove'];
export const SUFFIX_L = ['Isle', 'Island', 'Spire', 'Crag', 'Heights', 'Highlands'];

/** The suffixes an island of radius `r` (m) is named from. */
export const suffixesFor = (r) => (r < 90 ? SUFFIX_S : r < 190 ? SUFFIX_M : SUFFIX_L);
