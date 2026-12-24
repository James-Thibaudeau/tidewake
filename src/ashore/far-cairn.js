// His last cairn (Phase 24.5: docs/feature-plan.md, "What is out there"): the stack of stones on the beach of
// the far island nearest the way in (far-rules.js cairnIsland; world.js marks it `I.hisCairn`), with a page
// under its top stone: as far as he got. Here is how big it is and where it stands:
// - CAIRN: its stones, one on another, his red pennant on a pole of driftwood beside them, the ground it
//   takes and what you bump into. far-cairn-art.js draws it to these numbers.
// - placeCairn: where on the island's laid-out level it stands (layout.hisCairn), called by modules.js after
//   everything else and with no dice, so the rest of the island stays as it is: on the sand, near where you
//   land, a plain walk from the way up, its front to you as you come (set-pieces.js placeKit, which has the
//   set pieces' rules for ground).
// - cairnAtSea: where it stands on the island at sea, on the beach you see as you sail in.
// Lifting the stone and the page are cairn-play.js; the words are far-text.js (FAR_TEXT.cairn).
//
// Pure: no three.js and no DOM, so tools/check.mjs (`far`) runs it in Node.
import { placeKit } from './set-pieces.js';
import { FAR } from '../config.js';
import { TAU } from '../util.js';

// The stones from the ground up: [radius, height]. The page is under the last one.
export const STONES = [[0.68, 0.3], [0.58, 0.26], [0.49, 0.23], [0.4, 0.2], [0.33, 0.16], [0.3, 0.13]];
// How high the page lies: the top of the stone under the last.
export const PAGE_Y = STONES.slice(0, -1).reduce((y, [, h]) => y + h, 0);
// The pole his pennant is on, beside the stones and a little behind.
export const POLE = { x: 0.82, z: -0.42, top: 3.3 };

// The top stone held clear of the page: this far up, out towards you, and tipped (radians); and where you stand to do
// it (from the middle of the stack), your hands under the stone's near edge.
export const LIFTED = { up: 0.16, out: 0.2, tip: 0.35, stand: 1.0 };
/** How high your hands are with the stone `k` (0-1) of the way up: under its near edge. */
export const handsAt = (k) => PAGE_Y + 0.05 + k * (LIFTED.up + Math.sin(LIFTED.tip) * STONES[STONES.length - 1][0]);

/** The cairn as a kit (set-pieces.js has the fields); `near`: this close to where you stand to look at it,
 * you can lift the stone; `open`: no tree within this, so none is in the camera's way as you do. */
export const CAIRN = {
  r: 1.25, keep: 2.6, open: 10, tall: POLE.top, shore: true, stones: true, near: 1.1,
  solids: [{ cyl: [0, 0, 0.62, PAGE_Y + STONES[STONES.length - 1][1]] }, { cyl: [POLE.x, POLE.z, 0.1, POLE.top], tag: 'wood' }],
};

/** Where the cairn stands on a laid-out level: { x, y, z, rot, place, stand, way, r, keep, colliders } (placeKit's), or null. */
export const placeCairn = (L) => placeKit(L, 'cairn', CAIRN);

// At sea it is this many times its size, as the set pieces are, so it reads from the deck.
export const CAIRN_AT_SEA = 3;

/**
 * Where it stands on far island I at sea, in island space: { x, y, z, rot }, on dry sand on the side facing the way in
 * (`ground(lx, lz)`: the island as drawn), as low as the beach is flat, its front to the way in.
 */
export function cairnAtSea(I, ground) {
  const W = FAR.wayIn, d = Math.hypot(W.x - I.x, W.z - I.z) || 1, ux = (W.x - I.x) / d, uz = (W.z - I.z) / d;
  const r = CAIRN.r * CAIRN_AT_SEA, step = Math.max(2, I.r / 70), most = I.r * 1.15;
  let best = null;
  for (let x = -most; x <= most; x += step) for (let z = -most; z <= most; z += step) {
    const h = ground(x, z);
    if (!(h > 1 && h < 2.4)) continue;
    let lo = h, hi = h;
    for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU, g = ground(x + Math.cos(a) * r, z + Math.sin(a) * r); lo = Math.min(lo, g); hi = Math.max(hi, g); }
    if (lo < 0.4) continue;
    // (towards the way in, not far to either side of it, and level)
    const score = (x * ux + z * uz) / I.r - Math.abs(x * uz - z * ux) / I.r * 0.6 - (hi - lo) * 0.25;
    if (!best || score > best.score) best = { x, y: lo, z, score };
  }
  return best && { x: best.x, y: best.y, z: best.z, rot: Math.atan2(W.x - I.x - best.x, W.z - I.z - best.z) };
}
