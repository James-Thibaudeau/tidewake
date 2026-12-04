// Restoring grandfather's ship (Phase 10.3) and launching her (10.4), pure: the six stages, what each
// costs and where its piece waits, the save's record of it, and where the
// slipway's ways and the ship on them sit at Port Haven. No three.js and no
// DOM, so tools/check.mjs can run it in Node. The words are restore-text.js;
// the game's side is restore.js; the ship on the ways is sea-slipway.js.
//
// state.restore = {
//   open    the shipwright has brought it up (the first dock at Port Haven after the epilogue)
//   stage   0-7: the stages paid for. 0 she is on the rock; 1-6 at the slipway, one stage
//           more each time; 7 launched (launch.js)
//   sail    once launched, the sail round the point with Grandma aboard: 0 out to the rock,
//           1 past it and bound for home, 2 done (she is yours, and the shipwright switches ships)
//   have    the next stage's piece is aboard (never lost in a wreck)
//   ship    'own' | 'his': which ship you sail, once she is launched
//   livery  what his ship wears (paints.js): each ship keeps its own paint
// }
import { blankLivery, normalizeLivery } from './paints.js';

/**
 * The stages, 1-6. `from` is the landmark whose vault holds the stage's piece while it is the
 * stage being worked on (story.js's landmark ids), or null: gold only. Prices are the plan's
 * starting points: about 23,000 in all, roughly what the upgrades cost.
 */
export const STAGES = [
  null,
  { key: 'raise', cost: 2000, from: null },
  { key: 'hull', cost: 4000, from: 'grove' },
  { key: 'keel', cost: 4000, from: 'arch' },
  { key: 'mast', cost: 5000, from: 'ruins' },
  { key: 'sails', cost: 5000, from: 'volcano' },
  { key: 'cabin', cost: 3000, from: 'frost' },
];
export const LAST_STAGE = STAGES.length - 1;   // 6: she is finished, waiting on the ways
export const LAUNCHED = LAST_STAGE + 1;        // 7: launched (10.4)
export const SHIPS = ['own', 'his'];
export const SAIL = { out: 0, back: 1, done: 2 };

/**
 * The launch (launch.js), in seconds and metres: the pause after the bottle, how long she takes
 * down the ways and how far she runs (`run`) and then drifts, how long the town's fireworks are
 * watched, how close to the rock where she lay the sail with Grandma has to pass, and the hour
 * it is sailed at (sunset; the launch is `early` by that much of a day). `draft`: how deep her keel floats.
 */
export const LAUNCH_RULES = { bottle: 1.2, slide: 8, run: 46, drift: 10, sky: 15, rock: 70, sunset: 0.715, early: 0.02, draft: 1.5 };

/** Can you change ships? Once she is launched and has been sailed home with Grandma. */
export const canSwitch = (r) => (r?.stage || 0) >= LAUNCHED && (r.sail || 0) >= SAIL.done;

export const blankRestore = () => ({ open: false, stage: 0, have: false, sail: SAIL.out, ship: 'own', livery: blankLivery() });

/** A save's record of the restoration, whatever it held (a save from before it: she is still on the rock). */
export function normalizeRestore(r) {
  const out = blankRestore();
  if (!r || typeof r !== 'object') return out;
  out.stage = Number.isInteger(r.stage) ? Math.max(0, Math.min(LAUNCHED, r.stage)) : 0;
  out.open = !!r.open || out.stage > 0;
  out.have = !!r.have && out.stage < LAST_STAGE;
  // launched: the sail with Grandma is on his ship; after it, whichever you chose. Before: your own.
  if (out.stage >= LAUNCHED) {
    out.sail = Number.isInteger(r.sail) ? Math.max(SAIL.out, Math.min(SAIL.done, r.sail)) : SAIL.out;
    out.ship = out.sail < SAIL.done ? 'his' : SHIPS.includes(r.ship) ? r.ship : 'own';
  }
  out.livery = normalizeLivery(r.livery);
  return out;
}

/** The stage being worked on (1-6), or null before it opens and once she is finished. */
export function nextStage(r) {
  return r?.open && r.stage < LAST_STAGE ? r.stage + 1 : null;
}

/** Does the stage being worked on still need its piece brought in? */
export function needsPiece(r) {
  const n = nextStage(r);
  return !!(n && STAGES[n].from && !r.have);
}

/** Is she off the rock? (The wreck at sea keeps only its rocks, and the walk aboard is retired.) */
export const raised = (r) => (r?.stage || 0) >= 1;

// ------------------------------------------------------------------ the slipway
// Her lines are the wreck's (ashore/wreck.js): a hull 23.5 m long and 6.6 m across, the bow
// cone beyond. In ship space +z is towards the bow and y = 0 is the bottom of the keel.
export const SHIP = {
  half: 11.75,   // half the hull's length, stern to the root of the bow
  r: 3.3,        // the hull's radius (half her beam)
  bow: 4.4,      // the bow cone past `half`
  sprit: 3.2,    // the bowsprit past the bow (from stage 4)
  keel: 0.4,     // the keel below the hull's round
  deck: 2.8,     // the deck, above the bottom of the keel
};
/** The hull's centre line (its gunwale), above the bottom of the keel. */
export const HULL_Y = SHIP.keel + SHIP.r;

/**
 * The ways: two rails from the top of the beach down into the water, along the slipway's lot
 * (town-layout.js SLIPWAY). `slope` is the fall of the ways (rise over run); `land` is how far
 * past the lot's landward edge they start; `top` how far above the ground they start; `at` is
 * where the middle of her hull stands, along the lot (+ to seaward); `cradle` how high her keel
 * sits on its blocks above the rails; `gauge` the rails' half spacing.
 */
export const WAYS = { slope: 0.11, land: 0.5, top: 0.15, at: 3, cradle: 0.8, gauge: 1.6 };

/**
 * Where the ways and the ship stand, in the island's own space (as the town's lots are), from
 * the slipway's lot `R` (layoutTown's reserved 'slipway') and the island's ground `H(x, z)`
 * there. The bow points up the beach and the stern to the sea, as a ship is launched.
 * Returns {
 *   yaw       her heading: the bow up the beach
 *   pitch     how far her bow is raised (the ways' slope)
 *   x, y, z   the middle of her keel's bottom (where ship space's origin goes: a group there,
 *             turned 'YXZ' by `yaw` and then by -`pitch` about x, holds ship space)
 *   at(lx, d) a place on the lot: `lx` across, `d` along from its middle (+ to seaward): { x, z }
 *   rail(d)   the rails' top at `d` along the lot: { x, y, z }
 *   from, to  the ways' two ends along the lot, landward and seaward
 *   ship(sx, sy, sz)  a point of ship space in the island's: { x, y, z }
 * }
 */
export function slipwayFrame(R, H) {
  const c = Math.cos(R.yaw), s = Math.sin(R.yaw);
  const at = (lx, d) => ({ x: R.x + lx * c + d * s, z: R.z - lx * s + d * c });
  const from = -R.hd - WAYS.land, to = R.hd;
  const P0 = at(0, from), y0 = H(P0.x, P0.z) + WAYS.top;
  const rail = (d) => ({ ...at(0, d), y: y0 - (d - from) * WAYS.slope });
  const pitch = Math.atan(WAYS.slope), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const K = rail(WAYS.at);
  K.y += WAYS.cradle;
  // ship space's axes in the island's: x to her starboard, y her up, z her bow (up the beach, raised by the pitch)
  const X = [-c, 0, s], Y = [s * sp, cp, c * sp], Z = [-s * cp, sp, -c * cp];
  const ship = (sx, sy, sz) => ({ x: K.x + sx * X[0] + sy * Y[0] + sz * Z[0], y: K.y + sx * X[1] + sy * Y[1] + sz * Z[1], z: K.z + sx * X[2] + sy * Y[2] + sz * Z[2] });
  return { yaw: R.yaw + Math.PI, pitch, x: K.x, y: K.y, z: K.z, at, rail, from, to, ship };
}
