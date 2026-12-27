// What is called and said aboard his ship past the edge of the chart, the rules (Phase 24.8): which of Wren's calls
// fits land lying where it does, when a reef is called, and which of his crew speaks next. The words are FAR_TEXT.call
// and FAR_TEXT.crew (far-text.js), the game's side far-crew.js. Nothing here changes what is seen, or any number.
//
// Bearings are as in rogue.js: `rel` radians off the bow, positive to starboard. A point is a thirty-second of a circle.
//
// Pure: no three.js and no DOM.
import { FAR } from './config.js';
import { TAU, wrapAngle } from './util.js';
import { FAR_TEXT, fillFar } from './far-text.js';

export const POINT = TAU / 32;
const T = FAR_TEXT.call;

/** Where (x, z) lies off the bow of a boat at `b` ({ x, z }) heading `heading`. */
export const relTo = (b, heading, x, z) => wrapAngle(heading - Math.atan2(x - b.x, z - b.z));

/** The call for land `rel` off the bow: { line, side, points }, `line` a key of FAR_TEXT.call. Up to six points it is told by the point, then the beam, then astern. */
export function landCall(rel) {
  const n = Math.round(Math.abs(rel) / POINT), side = rel < 0 ? 'port' : 'starboard';
  if (n < 2) return { line: 'ahead', side, points: 0 };
  if (n <= 6) return { line: 'bow', side, points: n };
  return { line: n <= 11 ? 'beam' : 'astern', side, points: 0 };
}

/** What Wren calls for island I, `rel` off the bow (`harbour`: it is the far harbour, whose town she sees first). */
export function callFor(rel, harbour = false) {
  if (harbour) return T.harbor;
  const c = landCall(rel);
  return fillFar(T[c.line], { side: T.sides[c.side], points: T.points[c.points] });
}

/** What Wren calls for a reef `d` metres off (its middle) and `rel` off the bow, or null: only one ahead, near enough to matter. */
export function reefCall(d, rel) {
  if (d > FAR.reefCall || Math.abs(rel) > 6 * POINT) return null;
  return fillFar(T.reef, { side: T.sides[rel < 0 ? 'port' : 'starboard'] });
}

/**
 * Who of `aboard` (crew ids, in their order) has something still to say at `when` ('cross' | 'sea' | 'cairn'), or null;
 * `said` is state.far.said. At sea, Wren sees three more without a name, so she waits until there are (`unnamed`).
 */
export function speaker(aboard, said, when, unnamed = Infinity) {
  return aboard.find((id) => FAR_TEXT.crew[id] && !said?.[when]?.includes(id) && !(when === 'sea' && id === 'wren' && unnamed < 3)) || null;
}

/** Their line, with the island last named in it. */
export const crewLine = (id, when, island = '') => fillFar(FAR_TEXT.crew[id][when], { island });
