// The Tower plan (Phase 18): a small round island with one tall ruin in the
// middle. You walk up from the rowboat to the keep, a low drum of masonry, and
// climb its wall (a staircase; on a volcano further out a steam vent throws
// you up); you walk round the gallery on its top to the tower standing on it,
// and go up the tower's wall to the battlements (near home by a staircase
// round it in two flights with a rest between; further out by a ladder on an
// island about ladders, and on the rest by what is left of the tower's floors:
// ledges out of its wall, every other one crumbling a moment after you land on
// it, 18.5c). On an island about boulders (its `late` move: island-moves.js)
// the keep is wider and the tower stands on a footing about two metres tall,
// climbed from the gallery by a boulder pushed to its foot (boulderUp,
// coast-boulders.js). The summit is the tower's top. The chest's tree stands
// down on the island, off the way. The inside of the tower is not built.
// Pure data (no three.js); what it shares with the other plans for round
// islands is in inland.js, and with the plans that follow a coast in coast.js.
import { ASHORE } from '../../config.js';
import { lerp } from '../../util.js';
import { NoRoom } from './coast.js';
import { boulderUp, STEP } from './coast-boulders.js';
import { inlandPlan, up, merlons, INLAND_MODULES, ALL_BIOMES } from './inland.js';

const D = ASHORE.design;
// keep: the widest the keep may be (m, more on a bigger island); tower: the tower's; up: how tall the tower is over the keep
const DIALS = { easy: { keep: 8.6, tower: 4.6, up: 4.6 }, medium: { keep: 8.4, tower: 4.4, up: 5.8 }, hard: { keep: 8.2, tower: 4.2, up: 6.8 } };
// On an island about boulders the footing is as wide as the keep would be, and the keep wider by the gallery round
// the footing (room for a boulder's groove, m): the least each may be (the footing's, past the tower)
const FOOT = { room: 5.4, wider: 6.4, least: 13, ring: 1.6 };

function build(C) {
  const { T, tier, size, rng } = C, easy = tier === 'easy', K = DIALS[tier];
  const push = C.has('boulder');
  const [p] = C.peaks(1);
  if (!p) throw new NoRoom('no room for the keep');
  const keep = C.addHill(p, K.keep + size * 3 + (push ? FOOT.wider : 0), C.faceHeight() * 0.8, { look: 'masonry', wobble: 0.015, crown: 0, least: push ? FOOT.least : 7 });
  if (keep < 0) throw new NoRoom('no room for the keep');
  const Hk = C.hill(keep);
  const rise = Math.min(K.up + rng() * 1.2, D.ladder - 0.5);
  // (the footing, on an island about boulders: its top flat, its wall a step a boulder makes two hops of)
  const foot = push ? C.addHill({ x: Hk.x, z: Hk.z }, K.keep + size * 3, lerp(STEP.wall[0], STEP.wall[1], rng()), { on: keep, room: FOOT.room, least: K.tower + FOOT.ring, look: 'masonry', wobble: 0.01, crown: 0 }) : keep;
  if (foot < 0) throw new NoRoom('no room for the footing on the keep');
  const tower = C.addHill({ x: Hk.x, z: Hk.z }, K.tower, rise, { on: foot, room: 2.8, least: 3.4, look: 'masonry', wobble: 0.01, crown: 0 });
  if (tower < 0) throw new NoRoom('no room for the tower on the keep');
  up(C, keep, { parts: !easy && Hk.top - 2 > 4.8 ? 2 : 1, vent: true });
  C.lantern();
  if (push && !boulderUp(C, foot)) throw new NoRoom('no room for the boulder up to the footing');
  // (away from home the staircase is what is left of the tower's floors: ledges out of its wall, and every other one
  // gives way a moment after you land on it)
  const how = up(C, tower, { parts: 2, wall: 'mesa', ladder: true, lantern: false, crumble: true });
  const H = T.hills[tower];
  // (where you come up onto the top: the ladder's head, or the staircase's last step)
  const at = how === 'ladder' ? C.ladders[C.ladders.length - 1] : C.B.pieces[C.B.pieces.length - 1];
  const open = [Math.atan2((at.z ?? at.cz) - H.z, (at.x ?? at.cx) - H.x)];
  C.summit();
  merlons(C, tower, open);
  C.chest(C.spare());
  C.cache([C.farEnd(4), ...C.spare(6).slice(2)]);
}

/** The Tower plan (plans.js). */
export const TOWER = { name: 'tower', lv: 4, can: ['ladder'], late: ['boulder'], kinds: ['round', 'kidney', 'lobed'], biomes: ALL_BIOMES, fallback: 'climb', modules: INLAND_MODULES,
  layout: inlandPlan({ salt: 0x7043, kinds: ['round', 'kidney', 'lobed'], deep: 18 }, build) };
