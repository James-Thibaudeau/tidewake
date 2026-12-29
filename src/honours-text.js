// Honours' words (docs/feature-plan.md, Phase 21): every honour's name and line, the groups, the banner and
// the page. Pure: no three.js and no DOM. The rules are honours-rules.js. Blanks in {braces} are filled by
// the game: {name}, {n}, {of}, {day}, {at}, {left}, {reward}.

export const GROUP_NAMES = {
  sea: 'At sea',
  story: 'The story',
  sable: 'Captain Sable',
  ashore: 'Ashore',
  dive: 'Under the keel',
  life: 'The living sea',
  port: 'In port',
  far: 'Past the edge',
};

export const HONOUR_TEXT = {
  // at sea
  'sea:landfall': { name: 'Landfall', line: 'Chart an island beyond Port Haven' },
  'sea:chart25': { name: 'Mapmaker', line: 'Chart 25 islands' },
  'sea:chartAll': { name: 'The whole sea', line: 'Chart every island there is' },
  'sea:ports': { name: 'A berth in every port', line: 'Tie up at every port' },
  'sea:km100': { name: 'Sea legs', line: 'Sail 100 km' },
  'sea:km250': { name: 'A fair wind', line: 'Sail 250 km' },
  'sea:km500': { name: 'Blue water', line: 'Sail 500 km' },
  'sea:km1000': { name: 'Old salt', line: 'Sail 1,000 km' },
  'sea:km2500': { name: 'Shellback', line: 'Sail 2,500 km' },
  'sea:km5000': { name: 'Salt in the blood', line: 'Sail 5,000 km' },
  'sea:treasures': { name: 'X marks them all', line: 'Haul up every treasure on the chart' },
  'sea:wreck': { name: 'Learned the hard way', line: 'Lose a ship' },
  'sea:rogue': { name: 'Over the top', line: 'Meet a rogue wave' },
  'sea:shipshape': { name: 'Shipshape', line: 'Every part of the ship at its best' },
  'sea:anchor': { name: 'Fit for any shore', line: "The anchor's last refit" },
  'sea:storm': { name: 'Any port in a storm', line: 'Tie up while a storm is blowing' },
  // the story
  'story:anchor': { name: 'His anchor', line: "Fit grandfather's anchor" },
  'story:journals': { name: 'Seven journals', line: 'Find all seven' },
  'story:letters': { name: 'The letters', line: 'Open the chest in his cabin' },
  'story:eruption': { name: 'Everybody off', line: 'Bring the last boat out of Saltmarsh' },
  'story:town': { name: 'A bell for New Saltmarsh', line: "Do all five of the refugees' jobs" },
  'story:raised': { name: 'Off the rock', line: 'Raise his ship' },
  'story:launched': { name: 'Down the ways', line: 'Launch her' },
  'story:crew': { name: 'All hands', line: 'Find all six of his old crew' },
  'story:porch': { name: 'Told her everything', line: 'Grandma has heard it all' },
  // Captain Sable
  'sable:met': { name: 'A red sail', line: 'Meet the Redwing' },
  'sable:win': { name: 'Pipped', line: 'Beat Sable once' },
  'sable:wins': { name: 'Five to the good', line: 'Beat Sable five times' },
  'sable:lifeline': { name: 'Lifeline', line: 'Go into the Deep after a rival' },
  // ashore
  'ashore:first': { name: 'Boots on the sand', line: 'Go ashore on an island' },
  'ashore:chests10': { name: 'Ten lids lifted', line: "Open ten islands' chests" },
  'ashore:chestsAll': { name: 'Every last chest', line: 'Open the chest on every island that has one' },
  'ashore:biomes': { name: 'All weathers underfoot', line: 'A chest from each kind of island' },
  'ashore:landmarks': { name: 'Five summits', line: 'The top of all five landmarks' },
  'ashore:flowers10': { name: 'Pressed', line: 'Ten pages in the book' },
  'ashore:flowersAll': { name: 'The whole book', line: 'A page from every kind of island' },
  'ashore:night': { name: 'By lantern light', line: "Open an island's chest at night" },
  'ashore:idol': { name: "Tumbledown's idol", line: 'Out of the gate ahead of the stone' },
  'ashore:idolAll': { name: 'And every coin', line: 'The idol and every coin in one run' },
  'ridge': { name: 'Above the clouds', line: 'Tell of the walk' },
  // under the keel (the lines are working ones: docs/dive-text.md, section 8)
  'dive:first': { name: 'Over the side', line: 'Walk on the sea floor' },
  'dive:all': { name: 'Every fathom', line: 'Open the chest at every dive site' },
  'dive:life': { name: 'Good company', line: 'Meet all seven that live down there' },
  'dive:eye': { name: 'It looked back', line: 'Stand at the lip of the Deep' },
  // the living sea
  'life:first': { name: 'Something out there', line: 'Your first sighting' },
  'life:log': { name: 'The full log', line: 'See every kind in the log' },
  'life:whales': { name: 'Friend of whales', line: 'Five whales' },
  'life:ghost': { name: 'Third time, no fright', line: 'The ghost ship three times' },
  'life:aurora': { name: 'Lights in the north', line: 'The northern lights' },
  'life:rescue': { name: 'Five brought home', line: 'Carry five castaways to their ports' },
  'life:penpal': { name: 'Pen and paper', line: 'Meet the one who wrote back' },
  'life:reports': { name: 'Word gets round', line: 'Tell eight ports what you saw' },
  // in port
  'port:jobs10': { name: 'Odd jobs', line: 'Hand in ten jobs from the boards' },
  'port:jobs50': { name: 'Dependable', line: 'Hand in fifty' },
  'port:purse': { name: 'A full purse', line: '10,000 gold banked at once' },
  'port:wardrobe': { name: 'Dressed for it', line: 'Own twenty things to wear' },
  'port:paint': { name: 'A fresh coat', line: 'Buy something at the paint yard' },
  'port:cheer': { name: 'A cheer from the quay', line: 'Fire a rocket a port can see' },
  'port:cheerAll': { name: 'Every harbour lit', line: 'A cheer from every port' },
  'port:finale': { name: 'The grand finale', line: 'Set one off' },
  'port:shore': { name: 'Shore leave', line: 'Step ashore in a town' },
  'port:streets': { name: 'Knows every street', line: 'Walk all nine towns' },
  'port:seats': { name: 'The best seat in town', line: 'Sit on the bench at the top of every town' },
  'port:newbell': { name: 'Under the new bell', line: "Sit on New Saltmarsh's bench with the bell hung" },
  // past the edge of the chart (docs/far-sea-text.md, section 13)
  'far:crossed': { name: 'Off the paper', line: 'Sail off the edge of the chart' },
  'far:cairn': { name: 'As far as he got', line: 'Read the page under his last cairn' },
  'far:named': { name: 'Names for everything', line: 'Name an island past the edge' },
  'far:map': { name: 'A finished map', line: 'Name every island past the edge' },
  'far:harbour': { name: 'The third pier', line: 'Tie up at Rowanmouth' },
  'far:ports': { name: 'Every port in the east', line: 'Tie up at all three ports past the edge' },
  'far:house': { name: 'A light on the hill', line: 'Buy back the house on the hill' },
  // waiting for Phases 19 and 20 (not shown until their phase is in)
  'frost:avalanche': { name: 'Out between the horns', line: 'Outrun the avalanche' },
  'frost:all': { name: 'Powder and gold', line: 'Every coin in one run' },
  'yeti:freed': { name: 'Six knots', line: 'Free the Yeti' },
  'yeti:clean': { name: 'Not a snowflake on you', line: 'Free him without being hit' },
};

export const HONOUR_BANNER = {
  title: 'Honour: {name}',              // the line goes under it
  caught: 'Honours: {n} already yours',   // an old save's one banner
  caughtOne: 'Honours: one already yours',
};

export const HONOUR_PAGE = {
  tab: 'Honours',
  head: '{n} of {of}',
  next: 'Next: {reward} at {at} ({left} to go)',
  all: 'Every honour there is. For now.',
  of: '{n} of {of}',
  day: 'Day {day}',
  before: 'before the page was kept',
  notYet: 'Not yet',
};
