// The Spine plan (Phase 18): a long island walked end to end along its ridge.
// For sand bars, long islands and points. You land near one end, climb the
// first knoll (by a ladder on an island about ladders), and go from knoll to knoll along the island's spine (near home
// by railed bridges; further out over the tops of trees or stacks standing in
// the notches between them; on an island about ladders one of the notches, two
// on a long walk, is climbed down into by a ladder and out of by another:
// coast-notch.js), each a little higher than the last, to a tower of
// rock on the furthest: the summit (away from home, on an island about
// boulders, a low tower and a boulder pushed to its foot: coast-boulders.js, 18.5c). The chest's tree stands on open ground off
// the ridge, and a second pile of gold lies at the island's far end.
// Pure data (no three.js); what it shares with the other coast plans is in
// coast.js, coast-links.js and coast-ground.js.
import { coastPlan, NoRoom } from './coast.js';
import { span, bearing, climbOrLadder } from './coast-links.js';
import { crownOrStep } from './coast-boulders.js';
import { notchSites, openNotches, crossNotch } from './coast-notch.js';
import { GROUND } from './coast-ground.js';
import { STAIRS } from '../stairs.js';
import { difficultyFor } from '../kit.js';

const MODULES = [...Object.keys(STAIRS).map((k) => 'stair:' + k), 'vista', 'summit', 'gust', 'cache', 'span:bridge', 'span:ropeBridge', 'span:trees', 'span:stacks', 'span:palms', 'span:pines', 'span:plank',
  'branch:lookoutTree', 'branch:lookoutSpire', 'branch:lookoutPalm', 'branch:lookoutPine', 'ladder', 'notch', 'boulder'];
// knolls: how many (and one more on a big island); R: the widest a knoll may be; step: how much higher each is than the last (0 near home, where bridges join them)
const DIALS = { easy: { knolls: 2, R: 11, step: 0, tower: 3.2 }, medium: { knolls: 3, R: 10.5, step: 0.5, tower: 4.6 }, hard: { knolls: 3, R: 10, step: 0.7, tower: 5.6 } };
// On an island about ladders, the notches crossed by ladder: which of those with room for it (notchSites: the best is 0),
// tried in turn until one lays out, and after them all the walk with none. One on a medium island; two on a hard one with
// three notches or more, so one at least is always crossed as on any other Spine there.
const NOTCHES = { easy: [], medium: [[0], [1], [2]], hard: [[0, 1], [0], [1], [2]] };

function build(C) {
  const { tier, size } = C, easy = tier === 'easy', K = DIALS[tier];
  const want = K.knolls + (size > 0.5 ? 1 : 0), H1 = C.faceHeight() * 0.85;
  const sites = C.sites(want + 2, 0.12).filter((s) => s.deep >= GROUND.room + 4.6);
  const gapOf = C.farthest / (want + 2);
  const knolls = [];
  for (const s of sites) {
    if (knolls.length >= want) break;
    // (on an island about boulders the knolls' tops are flat: the last one's has the boulder's groove on it)
    const h = C.addHill(s, Math.min(knolls.length === want - 1 ? K.R + 3.5 : K.R, gapOf * 0.4), H1 + knolls.length * K.step, C.about('boulder') ? { crown: 0 } : {});
    if (h >= 0) knolls.push(h);
  }
  if (!knolls.length) throw new NoRoom('no room for a knoll');
  // (the notches' floors go in first, so that every walk over the low ground goes round them)
  let saddles = null;
  if (C.notch) {
    const sites = notchSites(C, knolls);
    if (C.notch.some((k) => !sites[k]) || (C.notch.length > 1 && knolls.length < 4)) throw new NoRoom('no room for a notch');
    saddles = openNotches(C, knolls, C.notch.map((k) => sites[k]));
  }
  const up = climbOrLadder(C, knolls[0], { parts: !easy && H1 > 4.6 ? 2 : 1, avoid: knolls.length > 1 ? [bearing(C, knolls[0], knolls[1])] : [] });
  if (C.notch && up !== 'ladder') throw new NoRoom('no ladder up the first knoll, where the move is met before a notch asks for it');
  C.lantern();
  for (let i = 1; i < knolls.length; i++) { if (saddles?.has(i)) crossNotch(C, knolls[i], saddles.get(i)); else span(C, knolls[i]); if (i === knolls.length >> 1) C.lantern(); }
  const last = knolls[knolls.length - 1];
  crownOrStep(C, last, K.tower + size * 1.5, { parts: easy ? 1 : 2 });
  C.summit();
  C.chest([...C.spare(), ...knolls.slice(0, -1).flatMap((h) => C.onTop(h))]);
  C.cache([C.farEnd(4), C.farEnd(3)]);
}

const SPEC = { salt: 0x5b1e, kinds: ['bar', 'long', 'point', 'teardrop'], deep: 18, sandy: (I) => I.form.kind === 'bar' }, laid = coastPlan(SPEC, build);
/** The plan's layout: on an island about ladders with a notch or two crossed by them, where one has room. */
function layout(I, opts) {
  if ((opts.moves || []).includes('ladder')) for (const notch of NOTCHES[difficultyFor(I, opts).tier]) {
    const L = laid(I, { ...opts, notch });
    if (!L.noRoom) return L;
  }
  return laid(I, opts);
}

/** The Spine plan (plans.js). */
export const SPINE = { name: 'spine', lv: 2, can: ['ladder'], more: { ladder: ['boulder'] }, kinds: ['bar', 'long', 'point', 'teardrop'], biomes: ['temperate', 'rocky', 'tropical', 'cold'], fallback: 'climb', modules: MODULES,
  layout: Object.assign(layout, { spec: SPEC }) };
