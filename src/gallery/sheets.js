// Contact sheets for the look-dev gallery: named grids of views, each cell a
// full set of gallery parameters. A sheet is drawn into one image, so every
// combination can be checked in one look and compared before and after a
// change. Plain data with no three.js, so tools/check.mjs can read it in Node.
//
// `make(base)` gets the parameters already in the URL, so a sheet can be
// narrowed: `?sheet=tops-back&bottom=skirt&pose=run` is the same grid with a
// skirt on, mid-stride.
import { stylesFor } from '../cosmetics.js';
import { POSES, LIGHTS, VIEWS, WEATHERS } from './presets.js';
import { ASHORE_BIOMES } from '../config.js';
import { paintsOf } from '../paints.js';
import { KINDS, SPECIALS } from '../fireworks/shells.js';
import { PORTS } from '../town-styles.js';
import { FLOWER_KINDS } from '../ashore/flowers.js';

const ids = (slot) => stylesFor(slot).map((s) => s.style);
const TOWNS = Object.keys(PORTS).filter((k) => PORTS[k].ready);   // the ports whose towns are built
const paintIds = (kind) => paintsOf(kind).map((p) => p.id);

// The ship's paint-yard parameters (subjects.js), and the part of the livery
// each one sets (`hull` and `sail` already name an upgrade tier).
export const PAINT_PARAMS = { hullPaint: 'hull', trim: 'trim', deck: 'deck', cloth: 'sail', emblem: 'emblem', flag: 'flag', pennant: 'pennant', figurehead: 'figurehead' };
const PORTRAIT = [250, 330], LANDSCAPE = [420, 300], SQUARE = [300, 300], SMALL = [200, 200];

// A sheet of another subject keeps only how things are lit, not what was showing.
const LIT = ['light', 'day', 'weather', 'sun', 'ink', 'waves', 'sea', 'zone', 'severity', 'rogue', 'from', 'fx'];
function carry(base, fixed) {
  if (!fixed.show || fixed.show === (base.show || 'outfit')) return { ...base, ...fixed };
  return { ...Object.fromEntries(LIT.filter((k) => k in base).map((k) => [k, base[k]])), ...fixed };
}

/** Every value of one parameter against every value of another; the longer list runs across. */
function grid(rowKey, rows, colKey, cols, fixed) {
  if (rows.length > cols.length) return grid(colKey, cols, rowKey, rows, fixed);
  return (base) => ({
    cols: cols.length,
    cells: rows.flatMap((r) => cols.map((c) => ({ label: `${r} · ${c}`, q: { ...carry(base, fixed), [rowKey]: r, [colKey]: c } }))),
  });
}
/** Named rows, each a set of parameters of its own, against every value of one parameter. */
function rows(named, colKey, cols, fixed) {
  return (base) => ({
    cols: cols.length,
    cells: Object.entries(named).flatMap(([name, r]) => cols.map((c) => ({ label: `${name} · ${c}`, q: { ...carry(base, fixed), severity: null, ...r, [colKey]: c } }))),
  });
}
// The sea's places, plain to rough; the three rough zones by name, from inside and from outside.
const ZONES = { coastal: { zone: 'coastal' }, shallows: { zone: 'shallows' }, bank: { zone: 'bank' }, open: { zone: 'open' },
  'outer swell': { zone: 'rough', severity: '1' }, 'cinder rip': { zone: 'rough', severity: '2' }, 'frostspire reach': { zone: 'rough', severity: '3' } };
const ROUGH_VIEWS = { 'outer swell': { zone: 'rough', severity: '1' }, 'cinder rip': { zone: 'rough', severity: '2' }, 'frostspire reach': { zone: 'rough', severity: '3' },
  'swell, from outside': { zone: 'offing', severity: '1' }, 'rip, from outside': { zone: 'offing', severity: '2' }, 'reach, from outside': { zone: 'offing', severity: '3' } };
/** Named rows, each its own parameters plus `keys` all set to the column's value, against `cols`. */
function paired(named, keys, cols, fixed) {
  return (base) => ({
    cols: cols.length,
    cells: Object.entries(named).flatMap(([name, r]) => cols.map((c) => ({ label: `${name} · ${c}`, q: { ...carry(base, fixed), ...r, ...Object.fromEntries(keys.map((k) => [k, c])) } }))),
  });
}
const HIS_ROWS = { 'his ship': { hull: 'his' }, 'hull 5': { hull: null } };
const TIER_ROWS = (tiers) => Object.fromEntries(tiers.map((t) => [`tier ${t}`, { tier: t }]));
/** One value after another, `cols` to a row. */
function strip(key, values, fixed, cols = values.length) {
  return (base) => ({ cols, cells: values.map((v) => ({ label: String(v), q: { ...carry(base, fixed), [key]: v } })) });
}

export const SHEETS = {
  // ---- outfits: where clothes meet
  'tops-back': { about: 'Every top with every bag, from behind', tile: PORTRAIT, make: grid('top', ids('top'), 'extra', ids('extra'), { show: 'outfit', view: 'back' }) },
  'tops-side': { about: 'Every top with every bag, from the side', tile: PORTRAIT, make: grid('top', ids('top'), 'extra', ids('extra'), { show: 'outfit', view: 'side' }) },
  'tops-front': { about: 'Every top with every neckwear, from the front', tile: PORTRAIT, make: grid('top', ids('top'), 'neck', ids('neck'), { show: 'outfit', view: 'front' }) },
  'pins': { about: 'Every top with every bag or pin, from the front', tile: PORTRAIT, make: grid('top', ids('top'), 'extra', ids('extra'), { show: 'outfit', view: 'front' }) },
  'scarves': { about: 'Every top with every neckwear, from behind (the scarf tail)', tile: PORTRAIT, make: grid('top', ids('top'), 'neck', ids('neck'), { show: 'outfit', view: 'rear' }) },
  'bottoms': { about: 'Every top over every bottom', tile: PORTRAIT, make: grid('top', ids('top'), 'bottom', ids('bottom'), { show: 'outfit', view: 'quarter' }) },
  'running': { about: 'Every top over every bottom, mid-stride at a run', tile: PORTRAIT, make: grid('top', ids('top'), 'bottom', ids('bottom'), { show: 'outfit', view: 'quarter', pose: 'run', phase: '0.15' }) },
  'hats': { about: 'Every hat on every hair style', tile: SMALL, make: grid('hair', ids('hair'), 'hat', ids('hat'), { show: 'outfit', view: 'face' }) },
  'boots': { about: 'Every pair of boots under every bottom', tile: PORTRAIT, make: grid('bottom', ids('bottom'), 'boots', ids('boots'), { show: 'outfit', view: 'quarter' }) },
  'poses': { about: 'The current outfit in every pose, front, side and back', tile: PORTRAIT, make: grid('view', ['front', 'side', 'back'], 'pose', Object.keys(POSES), { show: 'outfit', phase: '0.15' }) },
  'crew': { about: "His old crew (crew-text.js), each in their own clothes and keepsake: front, quarter, side and back, and close on the face", tile: PORTRAIT, make: grid('profile', ['hattie', 'bram', 'wren', 'chips', 'ingrid', 'pip'], 'view', ['front', 'quarter', 'side', 'back', 'face'], { show: 'outfit' }) },
  'dust': { about: 'The dust at the feet (ashore/feel.js) on every surface: a take-off, a landing and a sharp turn at a run, early and late', tile: PORTRAIT, make: rows({ 'take-off': { dust: 'jump', pose: 'jump' }, 'landing': { dust: 'land' }, 'landing, late': { dust: 'land', age: '0.45' }, 'turn': { dust: 'turn', pose: 'run', phase: '0.15' } }, 'surface', ['sand', 'grass', 'leaf', 'stone', 'wood', 'snow', 'water'], { show: 'outfit', view: 'quarter' }) },
  // ---- ships
  'ships': { about: 'Every upgrade tier, from the bow quarter and the side', tile: LANDSCAPE, make: grid('view', ['quarter', 'side'], 'tier', ['0', '1', '2', '3', '4', '5'], { show: 'ship' }) },
  'anchors': { about: 'Every anchor refit, close on the bow', tile: LANDSCAPE, make: strip('anchor', ['0', '1', '2', '3', '4'], { show: 'ship', view: 'bow', canvas: '0' }) },
  // ---- grandfather's ship (boat/his-ship.js): a hull style, beside the biggest tier for scale
  'his-ship': { about: "Grandfather's ship beside the Leviathan Flagship, both on every upgrade's top tier: from the bow quarter, the side, the stern quarter, astern, the game's own camera (the same distance for both, so her size shows) and above; then close on her stern, her whole hull and her figurehead", tile: LANDSCAPE, make: rows(HIS_ROWS, 'view', ['quarter', 'side', 'rear', 'back', 'sail', 'top', 'stern', 'waist', 'stem'], { show: 'ship', tier: '5' }) },
  'his-ship-crew': { about: "His old crew standing on grandfather's ship's deck (crew.js), sails furled so they show: close from the quarter, the bow, the stern, her waist and the helm, by day and at night", tile: LANDSCAPE, make: rows({ day: { light: 'noon' }, night: { light: 'night' } }, 'view', ['quarter', 'bow', 'stern', 'waist', 'helm'], { show: 'ship', tier: '5', hull: 'his', aboard: 'all', canvas: '0' }) },
  'his-ship-lights': { about: "Grandfather's ship and the Leviathan Flagship from the game's camera in every light: her gallery windows and lantern lit at night", tile: LANDSCAPE, make: rows(HIS_ROWS, 'light', ['dawn', 'noon', 'sunset', 'night', 'overcast'], { show: 'ship', tier: '5', view: 'sail' }) },
  'his-ship-tiers': { about: "Grandfather's ship on every upgrade tier (your upgrades set her rig, helm, keel and lantern, never her hull), sails up and furled", tile: LANDSCAPE, make: rows({ 'full sail': { canvas: '2' }, furled: { canvas: '0' } }, 'tier', ['0', '1', '2', '3', '4', '5'], { show: 'ship', hull: 'his', view: 'quarter' }) },
  'his-ship-paints': { about: "The paint yard on grandfather's ship: every paint on her hull, her trim and her deck, from the stern quarter", tile: LANDSCAPE, make: (base) => ({ cols: paintIds('paint').length,
    cells: ['hullPaint', 'trim', 'deck'].flatMap((k) => paintIds('paint').map((c) => ({ label: `${k} · ${c}`, q: { ...carry(base, { show: 'ship', hull: 'his', view: 'rear', tier: '3', anchor: 'none' }), [k]: c } }))) }) },
  'his-ship-marks': { about: "The paint yard on grandfather's ship: every cloth and every emblem from the side, every flag with its pennant at the masthead, every figurehead on her stem", tile: LANDSCAPE, make: (base) => ({ cols: 8,
    cells: [['cloth', 'side', ['cloth']], ['emblem', 'side', ['emblem']], ['flag', 'masthead', ['flag', 'pennant']], ['figurehead', 'stem', ['figurehead']]].flatMap(([kind, view, keys]) => paintIds(kind).map((c) => ({ label: `${kind} · ${c}`,
      q: { ...carry(base, { show: 'ship', hull: 'his', tier: '3', view, anchor: 'none' }), ...Object.fromEntries(keys.map((k) => [k, c])) } }))) }) },
  // ---- the paint yard (paints.js)
  'paints': { about: 'Every hull paint on hull tiers 0, 2 and 4, from the side', tile: LANDSCAPE, make: grid('tier', ['0', '2', '4'], 'hullPaint', paintIds('paint'), { show: 'ship', view: 'side' }) },
  'paint-parts': { about: 'Every paint on the hull, the trim and the deck of a tier 3 ship, close on the bow', tile: LANDSCAPE, make: (base) => ({ cols: paintIds('paint').length,
    cells: ['hullPaint', 'trim', 'deck'].flatMap((k) => paintIds('paint').map((c) => ({ label: `${k} · ${c}`, q: { ...carry(base, { show: 'ship', view: 'bow', tier: '3', anchor: 'none', canvas: '0' }), [k]: c } }))) }) },
  'cloths': { about: 'Every sail cloth on sail tiers 0, 2, 4 and 5, from the side', tile: LANDSCAPE, make: grid('tier', ['0', '2', '4', '5'], 'cloth', paintIds('cloth'), { show: 'ship', view: 'side' }) },
  'emblems': { about: 'Every sail emblem on tiers 0, 2 and 4, and on a midnight cloth, from the side', tile: LANDSCAPE, make: paired({ ...TIER_ROWS(['0', '2', '4']), 'midnight cloth': { tier: '2', cloth: 'midnight' } }, ['emblem'], paintIds('emblem'), { show: 'ship', view: 'side' }) },
  'flags': { about: 'Every flag at the masthead with the same pennant, on sail tiers 2, 3 and 4', tile: LANDSCAPE, make: paired(TIER_ROWS(['2', '3', '4']), ['flag', 'pennant'], paintIds('flag'), { show: 'ship', view: 'masthead', spyglass: '0' }) },
  'figureheads': { about: 'Every figurehead on every hull with a stem (tiers 2-5), close on the bow', tile: LANDSCAPE, make: grid('tier', ['2', '3', '4', '5'], 'figurehead', paintIds('figurehead'), { show: 'ship', view: 'stem', canvas: '0', anchor: 'none' }) },
  // ---- the living sea
  'sealife': { about: 'Everything the living sea turns up, one of each', tile: LANDSCAPE, make: strip('kind', ['whale', 'dolphin', 'turtle', 'gull', 'fish', 'bottle', 'berg', 'spout', 'ghost'], { show: 'sealife', view: 'quarter' }, 3) },
  'castaways': { about: 'Everyone a sandbar can have on it, then the afternoon fire, the fishing boat and the goat', tile: LANDSCAPE,
    make: (base) => ({ cols: 4, cells: [...['birdwatcher', 'goat', 'newlyweds', 'mapmaker', 'fisherman', 'hermit', 'fisher'].map((who) => ({ label: who, q: { ...carry(base, { show: 'sealife', view: 'quarter' }), kind: 'sandbar', who } })),
      { label: 'afternoon fire', q: { ...carry(base, { show: 'sealife', view: 'quarter' }), kind: 'sandbar', who: 'mapmaker', fire: '1' } },
      ...['fishing', 'goat'].map((kind) => ({ label: kind, q: { ...carry(base, { show: 'sealife', view: 'quarter' }), kind } }))] }) },
  // ---- the rival captain's set pieces (kraken.js, ashore/pacer.js)
  'kraken': { about: "The kraken round the held Redwing: one tentacle from its warning to going under again, and from the side as it stands; five at once, from above, in the rain and at night; then close on the tentacle, the coil over her foredeck and the eyes", tile: LANDSCAPE,
    make: (base) => ({ cols: 4, cells: [...['warn', 'risen', 'slam', 'lie', 'sink'].map((moment) => [moment, { moment }]), ['risen, from the side', { moment: 'risen', view: 'side' }],
      ['group', {}], ['group, from above', { view: 'top' }], ['group, rain', { weather: 'rain' }], ['group, night', { light: 'night' }],
      ['arm', { moment: 'risen', view: 'spot', at: 'arm' }], ['arm, coming down', { moment: 'slam', view: 'spot', at: 'arm' }], ['coil', { view: 'spot', at: 'coil' }], ['eyes', { view: 'spot', at: 'eyes' }], ['eyes, night', { view: 'spot', at: 'eyes', light: 'night' }]]
      .map(([label, q]) => ({ label, q: { ...carry(base, { show: 'kraken', view: 'quarter', moment: 'group' }), ...q } })) }) },
  'pacer': { about: "Sable on foot in a land race: waiting on the beach, at the countdown, running (held mid-stride), the crouch before a jump, mid-air, searching for a relic and at the summit, from the front, the side, behind, and from further off", tile: SQUARE,
    make: (base) => ({ cols: 4, cells: ['wait', 'ready', 'run', 'crouch', 'hop', 'search', 'top'].flatMap((moment) => ['front', 'side', 'back', 'wide'].map((side) => (
      { label: `${moment} · ${side}`, q: { ...carry(base, { show: 'pacer', view: 'spot' }), moment, side, ...(moment === 'run' ? { phase: '0.15' } : {}) } }))) }) },
  // ---- the pressed-flower book (ashore/flower-art.js)
  'flowers': { about: 'Every flower of the pressed-flower book as it grows ashore, by day and glowing at night', tile: SMALL, make: grid('light', ['noon', 'night'], 'kind', FLOWER_KINDS, { show: 'flower', view: 'quarter' }) },
  // ---- the northern lights (sea-aurora.js, sky.js)
  'aurora': { about: 'The northern lights over a night sea, on High and on Low: from astern, with more of the sky, the east end of the display, and looking away from it', tile: LANDSCAPE, make: rows({ High: { low: null }, Low: { low: '1' } }, 'at', ['north', 'wide', 'side', 'south'], { show: 'aurora', view: 'spot', light: 'night' }) },
  'aurora-swell': { about: 'The northern lights coming up, from a dark sky to their brightest, in clear and in breezy weather', tile: LANDSCAPE, make: grid('weather', ['clear', 'breezy'], 'k', ['0', '0.25', '0.5', '0.75', '1'], { show: 'aurora', view: 'spot', light: 'night' }) },
  // ---- fireworks (fireworks/shells.js)
  'fireworks': { about: 'Every firework at its best moment, by night and by day: the five kinds, then the specials', tile: [300, 330], make: grid('light', ['night', 'noon'], 'kind', [...KINDS, ...SPECIALS], { show: 'fireworks', view: 'spot' }) },
  'fireworks-low': { about: 'Every firework on Low quality (fewer sparks), by night and by day', tile: [300, 330], make: grid('light', ['night', 'noon'], 'kind', [...KINDS, ...SPECIALS], { show: 'fireworks', view: 'spot', low: '1' }) },
  'fireworks-ages': { about: 'One firework from just after the burst to its last sparks (kind=peony unless the page shows another), by night and by day', tile: [300, 330], make: (base) => grid('light', ['night', 'noon'], 'age', ['0.08', '0.3', '0.8', '1.5', '2.2', '3'], { show: 'fireworks', view: 'spot', kind: base.show === 'fireworks' && base.kind ? base.kind : 'peony' })(base) },
  // ---- the sea
  'sea': { about: 'The sea in every weather: from the helm, low over the water, from a tall masthead and from a gull', tile: LANDSCAPE, make: grid('view', ['sail', 'horizon', 'aloft', 'high'], 'weather', WEATHERS, { show: 'ship', tier: '2' }) },
  'sea-lights': { about: 'The sea under every light: from the helm, a tall masthead and a gull', tile: LANDSCAPE, make: grid('view', ['sail', 'aloft', 'high'], 'light', Object.keys(LIGHTS), { show: 'ship', tier: '2' }) },
  'sun': { about: 'Looking into the sun from dawn to its setting, in clear weather and in haze (open the page with fx=0 for the sun as Low draws it, with no bloom)', tile: LANDSCAPE, make: grid('weather', ['clear', 'haze'], 'day', ['0.262', '0.28', '0.4', '0.69', '0.71', '0.735', '0.75'], { show: 'ship', tier: '2', view: 'sun' }) },
  'sea-features': { about: "The sea's large features one at a time: none, the shallows, gusts, cloud shadows, all", tile: LANDSCAPE, make: grid('view', ['sail', 'high'], 'sea', ['0', 'shallows', 'gusts', 'shade', 'shallows,gusts,shade'], { show: 'ship', tier: '2', weather: 'breezy' }) },
  'sea-zones': { about: 'Every kind of sea under every light, from the helm: the plain coast, home waters and their edge, the open sea, and the three rough zones at their worst', tile: LANDSCAPE, make: rows(ZONES, 'light', Object.keys(LIGHTS), { show: 'ship', tier: '2', view: 'sail' }) },
  'rough': { about: 'Rough water in clear weather, from inside each zone and from 500 m outside it: from the helm, low over the water, a tall masthead and a gull', tile: LANDSCAPE, make: rows(ROUGH_VIEWS, 'view', ['sail', 'horizon', 'aloft', 'high'], { show: 'ship', tier: '2' }) },
  'rogue': { about: 'A rogue wave in the Frostspire Reach, coming in off the starboard bow: 4, 3, 2 and 1 seconds out, on the ship, and a second past; from the helm, low over the water and a tall masthead', tile: LANDSCAPE, make: grid('view', ['sail', 'horizon', 'aloft'], 'rogue', ['4', '3', '2', '1', '0', '-1'], { show: 'ship', tier: '2', zone: 'rough' }) },
  'shallows': { about: 'The clear shallows of home waters under every light: from the helm, low over the water, a tall masthead and a gull', tile: LANDSCAPE, make: grid('view', ['sail', 'horizon', 'aloft', 'high'], 'light', Object.keys(LIGHTS), { show: 'ship', tier: '2', zone: 'shallows' }) },
  // ---- places
  'islands': { about: 'A generated island in every biome you can land on: near home (easy), 2.5 km out (medium), 5 km out (hard) and 7.5 km out. A biome that counts its islands nearer than they are comes out gentler: cold ones are easy, easy, medium and hard', tile: LANDSCAPE, make: grid('biome', [...ASHORE_BIOMES], 'dist', ['900', '2500', '5000', '7500'], { show: 'level' }) },
  'island-places': { about: "A generated island's moat crossing, the start of each climb, the chest's branch and the top, close up: near home, 2.5 km, 5 km and 7.5 km out (biome=tropical and seed=77 unless the page shows a level)", tile: LANDSCAPE, make: (base) => grid('at', ['moat', 'cliff', 'mesa', 'chest', 'top'], 'dist', ['900', '2500', '5000', '7500'], { show: 'level', view: 'spot', biome: base.show === 'level' && base.biome ? base.biome : 'tropical', seed: base.show === 'level' && base.seed ? base.seed : '77' })(base) },
  'plans': { about: 'The plans that follow a coast (Phase 18), each on an island 2.5 km out: the whole level from the side you land on, the landing, the first of the way up, the last of it, the chest and the top (biome=temperate unless the page shows a level)', tile: LANDSCAPE, make: (base) => grid('plan', ['ring', 'twin', 'islets', 'spine', 'horn', 'cove'], 'at', ['whole', 'landing', 'cliff', 'mesa', 'chest', 'top'], { show: 'level', view: 'spot', dist: '2500', biome: base.show === 'level' && base.biome ? base.biome : 'temperate' })(base) },
  'plans-biomes': { about: 'The plans that follow a coast in every biome they have, whole: near home (easy) and 5 km out (hard)', tile: LANDSCAPE, make: rows({ 'temperate, near': { biome: 'temperate', dist: '900' }, 'rocky, far': { biome: 'rocky', dist: '5000' }, 'tropical, near': { biome: 'tropical', dist: '900' }, 'cold, far': { biome: 'cold', dist: '7500' } }, 'plan', ['ring', 'twin', 'islets', 'spine', 'horn', 'cove'], { show: 'level', view: 'spot', at: 'whole' }) },
  'temple': { about: 'The Sunken Temple from the sea: its portico, colonnade, steps, the sunken face and the hall, at noon, sunset and night', tile: LANDSCAPE, make: grid('at', ['portico', 'colonnade', 'steps', 'face', 'hall'], 'light', ['noon', 'sunset', 'night'], { show: 'temple', view: 'spot' }) },
  'cold-places': { about: "A cold island's own places, 2.5 km (easy), 5 km (medium) and 7.5 km (hard) out: its frozen pond, and its first gust of wind in the lull, as it stirs and as it blows (near home the gust is across a walk, further out across the hop after a rest)", tile: LANDSCAPE, make: rows({ pond: { at: 'pond' }, 'gust, in the lull': { at: 'gust', gust: 'calm' }, 'gust, stirring': { at: 'gust', gust: 'warn' }, 'gust, blowing': { at: 'gust', gust: 'blow' } }, 'dist', ['2500', '5000', '7500'], { show: 'level', biome: 'cold', view: 'spot' }) },
  'critters': { about: "Every biome's crab and gull on an island 5 km out: a crab walking its line, with its claws up at someone near, just after it has bumped them, and sulking; a gull circling its patch, hanging before a dive, and diving", tile: LANDSCAPE, make: rows({ 'crab': { at: 'crab' }, 'crab, claws up': { at: 'crab', critter: 'alert' }, 'crab, a bump': { at: 'crab', critter: 'snap' }, 'crab, sulking': { at: 'crab', critter: 'sulk' }, 'gull': { at: 'gull' }, 'gull, hanging': { at: 'gull', critter: 'hang' }, 'gull, diving': { at: 'gull', critter: 'dive' } }, 'biome', [...ASHORE_BIOMES], { show: 'level', dist: '5000', view: 'spot' }) },
  'temple-places': { about: "The Sunken Temple's walkable level, place by place: the whole of it, the beach, the causeway, the colonnade, the portico, the hall, the treasury, the gable, the shrine and the breach", tile: LANDSCAPE, make: strip('at', ['overview', 'sea', 'beach', 'causeway', 'colonnade', 'portico', 'hall', 'treasury', 'gable', 'shrine', 'breach', 'lantern'], { show: 'ruins', view: 'spot' }, 3) },
  'temple-night': { about: "The Sunken Temple's walkable level at night: the glowing water, the hall, the treasury", tile: LANDSCAPE, make: strip('at', ['overview', 'causeway', 'colonnade', 'hall', 'treasury', 'lantern'], { show: 'ruins', view: 'spot', light: 'night' }, 3) },
  'volcano': { about: 'Mount Cinderhorn from the sea: the whole mountain, its crown, the Horn, the river of lava and where it meets the sea, at noon, sunset and night', tile: LANDSCAPE, make: grid('at', ['mountain', 'crown', 'horn', 'river', 'shore'], 'light', ['noon', 'sunset', 'night'], { show: 'volcano', view: 'spot' }) },
  'forms': { about: 'Every island form, on the biggest island that has it: from straight above (as the chart draws it), from a deck 400 m off, from the crow\'s nest and from behind', tile: LANDSCAPE, make: grid('form', ['round', 'crescent', 'ring', 'cove', 'hook', 'kidney', 'twin', 'teardrop', 'point', 'long', 'lobed', 'cluster', 'bar'], 'at', ['chart', 'deck', 'crow', 'back'], { show: 'island', view: 'spot', light: 'noon' }) },
  'forms-small': { about: 'The forms a small island can take, on the smallest island that has each: twin, teardrop, cluster and bar, from above and from the crow\'s nest', tile: LANDSCAPE, make: grid('form', ['twin', 'teardrop', 'cluster', 'bar'], 'at', ['chart', 'crow'], { show: 'island', view: 'spot', light: 'noon', pick: '99' }) },
  'forms-water': { about: 'The water inside each shaped island: its far shore seen from the way in, and the way in itself', tile: LANDSCAPE, make: grid('name', ['Moon Island', 'Rook Isle', 'Pumice Atoll', 'Lagoon Atoll', 'Shell Heights', 'Saffron Cove', 'Cobalt Isle', 'Tern Crag', 'Kelp Island'], 'at', ['chart', 'bowl', 'mouth'], { show: 'island', view: 'spot', light: 'noon' }) },
  'moon-island': { about: 'Moon Island, the crescent: from above, from the deck, from the crow\'s nest, from behind, from inside its bowl, one horn, and the moonflowers on the bowl\'s shore, at noon, sunset and night', tile: LANDSCAPE, make: grid('at', ['chart', 'deck', 'crow', 'back', 'bowl', 'horn', 'flowers'], 'light', ['noon', 'sunset', 'night'], { show: 'island', name: 'Moon Island', view: 'spot' }) },
  'eruption': { about: 'The mountain behind Saltmarsh: at rest, each trip of the run under its own sky (clear, haze, ashfall), and Old Saltmarsh afterwards, as the jetty sees it, at noon, sunset and night', tile: LANDSCAPE, make: rows({ 'at rest': { trip: '0' }, 'trip 1': { trip: '1' }, 'trip 2': { trip: '2', weather: 'haze' }, 'trip 3': { trip: '3', weather: 'ashfall' }, afterwards: { after: '1', weather: 'cloudy' } }, 'light', ['noon', 'sunset', 'night'], { show: 'eruption', view: 'spot', at: 'mountain' }) },
  'eruption-after': { about: "The world after the mountain woke: Old Saltmarsh's summit, its buried town and old pier; New Saltmarsh's camp round the jetty, and the channel, at noon, sunset and night", tile: LANDSCAPE, make: grid('at', ['summit', 'town', 'dock', 'camp', 'jetty', 'channel'], 'light', ['noon', 'sunset', 'night'], { show: 'eruption', view: 'spot', after: '1' }) },
  'new-saltmarsh': { about: "New Saltmarsh growing back, as you sail in: the camp and its four posts; gardens, the first frames and the tower's first stage; finished houses, the crane and the tower at its full height; the bell hung, the scaffolding still up. Each at noon, sunset and night", tile: LANDSCAPE, make: rows({ camp: { grown: '0' }, 'gardens and frames': { grown: '1' }, 'houses and the tower': { grown: '2' }, 'the bell': { grown: '3' } }, 'light', ['noon', 'sunset', 'night'], { show: 'eruption', view: 'spot', after: '1', at: 'newtown' }) },
  'new-saltmarsh-places': { about: "New Saltmarsh's four looks, place by place: the jetty, the camp on the beach, the tower, the houses, the gardens and the crane", tile: LANDSCAPE, make: grid('at', ['jetty', 'camp', 'tower', 'houses', 'gardens', 'crane'], 'grown', ['0', '1', '2', '3'], { show: 'eruption', view: 'spot', after: '1' }) },
  'new-saltmarsh-night': { about: "New Saltmarsh's four looks after dark, place by place: lit windows in the finished houses, lanterns on the scaffolding and the frames, the camp's fires", tile: LANDSCAPE, make: grid('at', ['newtown', 'camp', 'tower', 'houses'], 'grown', ['0', '1', '2', '3'], { show: 'eruption', view: 'spot', after: '1', light: 'night' }) },
  'saltmarsh': { about: "Saltmarsh Harbor and Saffron Reach before anything erupts: the mountain, its summit and the wisp of cloud on it, the town under it, the dock, Saffron Reach, its fishing jetty and the channel between, at noon, sunset and night", tile: LANDSCAPE, make: grid('at', ['mountain', 'summit', 'town', 'dock', 'reach', 'jetty', 'channel'], 'light', ['noon', 'sunset', 'night'], { show: 'eruption', view: 'spot' }) },
  'towns': { about: 'Every port that has its town, from a deck 400 m out on the way in, at noon, sunset and night: the test is whether you can name each one with the labels covered', tile: LANDSCAPE, make: grid('port', TOWNS, 'light', ['noon', 'sunset', 'night'], { show: 'town', view: 'deck' }) },
  'town-places': { about: "One port's town (Port Haven unless the page shows another), place by place, by day and by night: the whole of it, from the crow's nest, from above, the quay, the main street, the square, its feature, the lighthouse, and what that port alone has (Grandma's cottage and the slipway's lot, the salt pans, the houses on piles, the lantern stair, the line of mills), the beach and a ship at the quay", tile: LANDSCAPE, make: (base) => {
    const port = base.show === 'town' && base.port ? base.port : 'Port Haven', P = Object.entries(PORTS).find(([k]) => k.toLowerCase() === port.toLowerCase())?.[1] || {};
    const own = [...(P.cottage ? ['cottage'] : []), ...(P.slipway ? ['slipway'] : []), ...(P.pans ? ['pans'] : []), ...(P.stilts ? ['stilts'] : []), ...(P.feature === 'lanternStair' ? ['stair'] : []), ...(P.feature === 'windmills' ? ['mills'] : [])];
    return { cols: 4,
      cells: [['town', 'spot'], ['crow', 'crow'], ['chart', 'chart'], ['quay', 'spot'], ['street', 'spot'], ['square', 'spot'], ['feature', 'spot'], ['light', 'spot'], ...own.map((at) => [at, 'spot']), ['beach', 'spot'], ['quay, with a ship', 'spot']].flatMap(([at, view]) => ['noon', 'night'].map((light) => (
        { label: `${at} · ${light}`, q: { ...carry(base, { show: 'town', port, view, light }), ...(view === 'spot' && at !== 'town' ? { at: at.split(',')[0] } : {}), ...(at.includes('ship') ? { ship: '4' } : {}) } }))) };
  } },
  'restore': { about: "Grandfather's ship on Port Haven's slipway, stage by stage (0 the empty ways, 1 off the rock and broken in two, 2 her hull mended, 3 a new keel, 4 masts and figurehead, 5 sails and rigging, 6 his cabin, his lamp lit at night): close at noon, from the sea on the way in, and close at night", tile: LANDSCAPE, make: rows({ 'close, noon': { at: 'ship', view: 'spot', light: 'noon' }, 'from the sea': { view: 'crow', light: 'noon' }, 'close, night': { at: 'ship', view: 'spot', light: 'night' } }, 'restore', ['0', '1', '2', '3', '4', '5', '6'], { show: 'town', port: 'Port Haven' }) },
  'restore-site': { about: "The rock past the point before and after she is raised: the wreck, then her rocks with the buoy where she lay and the plaque, at noon, sunset and night", tile: LANDSCAPE, make: grid('raised', ['0', '1'], 'light', ['noon', 'sunset', 'night'], { show: 'wreck', view: 'quarter' }) },
  'towns-low': { about: 'Every port that has its town at night on Low, from a deck 400 m out and from the crow\'s nest: what the cheapest town looks like after dark', tile: LANDSCAPE, make: grid('port', TOWNS, 'view', ['deck', 'crow'], { show: 'town', light: 'night', low: '1' }) },
  'town-kits': { about: "Each built port's kit in its colours, every template side by side, with a ship of tier 1 and one of tier 5 in front: a town mustn't make the ship look like a toy, or the other way round", tile: LANDSCAPE, make: rows(Object.fromEntries(TOWNS.map((port) => [port, { port }])), 'light', ['noon', 'night'], { show: 'kit', view: 'quarter' }) },
  'town-far': { about: "One port's town as it is drawn from further and further off (near, mid, far), on High and on Low, at noon and at night, from the crow's nest", tile: LANDSCAPE, make: (base) => rows({ 'high, noon': { light: 'noon' }, 'high, night': { light: 'night' }, 'low, noon': { light: 'noon', low: '1' }, 'low, night': { light: 'night', low: '1' } }, 'lod', ['near', 'mid', 'far'], { show: 'town', port: base.show === 'town' && base.port ? base.port : 'Port Haven', view: 'crow' })(base) },
  'cinderhorn-places': { about: "Mount Cinderhorn's walkable level, place by place: the whole of it, the beach and the forge, the old flow, the face and a vent, the shoulder, the crater, the descent and the fall of lava, the ridge, the knoll and the tally marks, the chimney, the broken rim, the Horn and its tip", tile: LANDSCAPE, make: strip('at', ['overview', 'sea', 'beach', 'forge', 'flow', 'wall', 'vent', 'shoulder', 'crater', 'descent', 'fall', 'ridge', 'knoll', 'tally', 'chimney', 'rim', 'horn', 'tip'], { show: 'cinderhorn', view: 'spot' }, 3) },
  'cinderhorn-night': { about: "Mount Cinderhorn's walkable level at night: the lava's light in the crater, on the descent and on the knoll", tile: LANDSCAPE, make: strip('at', ['overview', 'shoulder', 'crater', 'descent', 'fall', 'knoll', 'chimney', 'horn', 'lantern'], { show: 'cinderhorn', view: 'spot', light: 'night' }, 3) },
  'spire': { about: 'Frostspire from the sea: the whole island, the spire, the Tooth, the glacier and its ice cliff, and the sky over it, at noon, sunset and night (the aurora)', tile: LANDSCAPE, make: grid('at', ['island', 'spire', 'tooth', 'glacier', 'cliff', 'aurora'], 'light', ['noon', 'sunset', 'night'], { show: 'spire', view: 'spot' }) },
  'frostspire-places': { about: "Frostspire's walkable level, place by place: the whole of it, the beach, his snowshoes and the glacier, the frozen pool and the ice cave, the spire's foot, the first ice, a gust, the balcony and his high camp, the ice pillars, the upper turn, the shoulder, the needle, the summit and the block of ice, the ice slide (all of it, the tongue it leaves from, where it lands), the bridge, the Tooth and its tip", tile: LANDSCAPE, make: strip('at', ['overview', 'sea', 'beach', 'snowshoes', 'glacier', 'pool', 'cave', 'foot', 'ice', 'low', 'gust', 'balcony', 'camp', 'pillars', 'upper', 'half', 'shoulder', 'needle', 'summit', 'block', 'slide', 'tongue', 'landing', 'bridge', 'tooth', 'tip'], { show: 'frostspire', view: 'spot' }, 4) },
  'frostspire-night': { about: "Frostspire's walkable level at night: the snow under the moon, the balcony, the bridge, the summit, the ice slide", tile: LANDSCAPE, make: strip('at', ['overview', 'beach', 'balcony', 'bridge', 'shoulder', 'summit', 'slide', 'landing'], { show: 'frostspire', view: 'spot', light: 'night' }, 4) },
  'ridge-data': { about: "The ridge walk's baked data, before any level is built on it: the whole of the real ground with the real path on it, then place by place along the walk, each looking the way you'd be walking (the Stairway to Heaven in yellow, from its head and from its foot)", tile: LANDSCAPE, make: strip('at', ['data', 'areeiro', 'nest', 'stairway', 'foot', 'rija', 'tunnel', 'torres', 'saddle', 'abrigo', 'ruivo'], { show: 'ridge', view: 'spot', data: '1' }, 4) },
  'ridge-places': { about: "The ridge walk, place by place, the way you'd be walking: the whole of it, the beach under the cloud, the zigzag and a corner of it, Pico do Areeiro and the welcome sign, the ridge out, the Ninho da Manta, the crest, the Stairway to Heaven from its head and its foot, Pedra Rija's stepping stone, a hairpin, a tunnel and the stones round its mouth, the boulder, the scramble below Pico das Torres, the saddle, the Casa de Abrigo, Pico Ruivo, and the walk seen from beyond it", tile: LANDSCAPE, make: strip('at', ['overview', 'beach', 'zigzag', 'corner', 'areeiro', 'sign', 'ridge', 'nest', 'crest', 'stairway', 'foot', 'rija', 'hairpin', 'tunnel', 'mouth', 'boulder', 'torres', 'saddle', 'abrigo', 'ruivo', 'back'], { show: 'ridge', view: 'spot' }, 6) },
  'ridge-dawn': { about: "The ridge walk at dawn, when it is most itself: Pico do Areeiro and the welcome sign, the Stairway to Heaven from its head and its foot, the radar station from the Stairway, the saddle in the cloud, Pico Ruivo, and the whole walk", tile: LANDSCAPE, make: strip('at', ['areeiro', 'sign', 'stairway', 'foot', 'lookback', 'saddle', 'ruivo', 'overview'], { show: 'ridge', view: 'spot', light: 'dawn' }, 4) },
  'ridge-night': { about: "The ridge walk at night: the radar station with the red light on its mast and its windows lit, the welcome sign, the Stairway to Heaven, a tunnel's lamps, the hut's window, the saddle in the cloud with its lanterns, Pico Ruivo", tile: LANDSCAPE, make: strip('at', ['areeiro', 'dome', 'sign', 'stairway', 'mouth', 'abrigo', 'incloud', 'ruivo'], { show: 'ridge', view: 'spot', light: 'night' }, 4) },
  'ridge-look': { about: "The eight pictures that say whether the ridge walk looks finished: the Stairway to Heaven from its foot and from its head, a tunnel, the radar station close up and from the head of the Stairway, the saddle in the cloud, Pico Ruivo, and the whole walk", tile: LANDSCAPE, make: strip('at', ['foot', 'stairway', 'tunnel', 'dome', 'lookback', 'saddle', 'ruivo', 'overview'], { show: 'ridge', view: 'spot' }, 4) },
  'tumbledown-places': { about: "Tumbledown Key's walkable level, place by place: the whole of it and from the sea's side, the beach, the gate (shut, and with its stone down), the boulder and its groove, the first court, a ladder, the terrace, the gorge and its two vines, the fig, the river's fall, the chest's ledge, the upper terrace, the shrine, its ladder and the idol, the door the great stone waits in, the gully, its bend, and the run down to the gate", tile: LANDSCAPE, make: (base) => { const S = strip('at', ['overview', 'sea', 'beach', 'gate', 'boulder', 'court', 'ladder', 'terrace', 'gorge', 'vines', 'fig', 'fall', 'chest', 'upper', 'shrine', 'last', 'idol', 'door', 'gully', 'bend', 'run'], { show: 'tumbledown', view: 'spot' }, 4)(base); S.cells.splice(4, 0, { label: 'gate, open', q: { show: 'tumbledown', view: 'spot', at: 'gate', fallen: '1' } }); return S; } },
  'tumbledown-sea': { about: "Tumbledown Key at sea before and after the idol is carried out: from the deck, from the crow's nest, the ruin on its hill and the gate on its beach (the great stone in the ruin's doorway before, jammed in the gate after)", tile: LANDSCAPE, make: grid('at', ['deck', 'crow', 'ruin', 'gate'], 'tumbled', ['0', '1'], { show: 'island', name: 'Tumbledown Key', view: 'spot', light: 'noon' }) },
  'ridge-reward': { about: "Spindle Highlands at sea before and after the ridge walk is reported: from the deck, from the crow's nest, and its peak close, where the radar dome stands once the report is in (and nothing before)", tile: LANDSCAPE, make: grid('at', ['deck', 'crow', 'dome'], 'reported', ['0', '1'], { show: 'island', name: 'Spindle Highlands', view: 'spot', light: 'noon' }) },
  'archway-story': { about: "Archway Isle's story places, close up", tile: LANDSCAPE, make: strip('at', ['cove', 'keystone', 'lantern', 'stack'], { show: 'archway', view: 'spot' }, 2) },
  // ---- anything: the subject already in the URL
  'views': { about: 'The current subject from every fitted camera', tile: SQUARE, make: strip('view', Object.keys(VIEWS).filter((v) => VIEWS[v].kind === 'fit'), {}, 3) },
  'lights': { about: 'The current subject under every light', tile: LANDSCAPE, make: strip('light', Object.keys(LIGHTS), {}, 2) },
  'distance': { about: 'The current subject up close and from the game cameras', tile: LANDSCAPE, make: strip('view', ['quarter', 'foot', 'sail'], {}) },
};

/** The props sheet needs the prop list, which only exists once three.js has built it. */
export function propSheet(names) {
  return { about: 'Every prop', tile: SQUARE, make: strip('id', names, { show: 'prop', view: 'quarter' }, 6) };
}
