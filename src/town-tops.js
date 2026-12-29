// The top of each town's way up (Phase 22.6): the bench's view and the keepsake beside it, as data per town.
//   TOPS[port]        { piece | paint, wrap, view }: what waits there (a wardrobe piece's id, cosmetics.js, or a
//                     thing at the paint yard, paints.js), the colour of the cloth it is done up in, and how the view is framed
//   topOf(port)       a town's, or a plain one for a town that has none written yet (no keepsake and no parcel, the plain view):
//                     so a tenth town needs only its line here
//   topWaits(port, stage)   is there anything left by its bench (at a camp: with the town as far on as `stage`)
//   viewOf(level, port, { ship, tall })   where the camera stands while you sit, and which way it looks
//   takeTop(state, key)   sit down there: true the first time, when the keepsake is yours (kept in town-record.js, whose townKey the `key` is)
//   sitOut(level, port, o)  what is wrong with a view: something in its way, the ship not seen (for tools/check.mjs)
//   climbOf(level, pos, y)  how near the top of the way up you are, 0-1 (for the score)
// A view is told from the bench: its eye `right`, `up` and `back` of the bench's middle (m), and it looks `turn`
// from the way to your ship (rad, + to the left) and `tip` down. On a phone held upright (`tall`) the picture is
// narrow: it looks straight at the ship, a little further down.
// Pure: no three.js, no DOM.
import { raycast } from './ashore/collide.js';
import { spanOf, inPlan, TOWN_WALK } from './ashore/town-ways.js';
import { townRecord } from './town-record.js';

const PLAIN = { right: 0.8, up: 4, back: 2.8, turn: 0.1, tip: 0.2 };
// (a tower's bench has the shaft at its back: the view is from over your head)
const SHAFT = { right: 0, up: 2.2, back: -0.65 };

export const TOPS = {
  'Port Haven': { piece: 'neck:harborScarf', wrap: '#4f6fa8', view: SHAFT },
  'Saltmarsh Harbor': { piece: 'hat:saltPanner', wrap: '#d9c48a', view: SHAFT },
  'Driftwood Landing': { piece: 'top:smock', wrap: '#8a9a8f', view: { right: 0.4, up: 4, back: 1.8, turn: -0.2 } },
  Northwatch: { piece: 'neck:watchCloak', wrap: '#7d838c', view: { up: 4.6, back: 2.8, turn: -0.08 } },
  Coralgate: { piece: 'extra:coralBrooch', wrap: '#e58d86', view: { right: 0, up: 2.7, back: -1.2, turn: 0.15, tip: 0.33 } },
  Frostharbor: { piece: 'neck:furCollar', wrap: '#7a5a42', view: { right: -3.2, up: 5.8, back: -3.4, turn: 0.02 } },
  Lanternfall: { paint: 'masthead:paperLantern', wrap: '#e8743a', view: { right: 1.3, up: 2.1, back: 1.5 } },
  Brightwater: { piece: 'extra:redSash', wrap: '#c9372f', view: { up: 4.2, back: 2.8 } },
  Windrest: { piece: 'hat:millerCap', wrap: '#efe6d2', view: { right: 1.6, up: 5.4, back: -3.4, turn: -0.12 } },
  Warmwell: { piece: 'top:quilted', wrap: '#5a7fa8', carry: 28, view: { right: 4, up: 7, back: -5, turn: -0.3, tip: 0.28 } },
  Lionhead: { paint: 'figurehead:lionDog', wrap: '#d2552f', view: { right: 0.4, up: 2, back: -0.2 } },
  // (from the scaffolding round the bell tower, and at first a plank by its four posts. Its keepsake is there once the bell
  // hangs (`from`: the look it is there from): till then sitting there is only the view, and keeps no record)
  'New Saltmarsh': { piece: 'extra:spoonPin', from: 3, wrap: '#8fa9a0', view: SHAFT },
  Rowanmouth: { piece: 'hat:headband', wrap: '#3f5488', view: { right: -5, up: 8, back: -5, tip: 0.15 } },
};

export const topOf = (port) => ({ wrap: null, ...TOPS[port], view: { ...PLAIN, ...TOPS[port]?.view } });

/** Is there a keepsake by `port`'s bench: one written for it, and the town far enough on (`stage`: a camp's look, camp-layout.js)? */
export const topWaits = (port, stage = 0) => { const T = TOPS[port]; return !!(T?.piece || T?.paint) && (stage || 0) >= (T.from || 0); };

/** The middle of the bench of level L, on the ground (its `sit` spot is in front of it). */
export function benchOf(L) {
  const B = L.way.bench, d = TOWN_WALK.bench.sit;
  return { x: B.x - Math.sin(B.yaw) * d, y: B.y, z: B.z - Math.cos(B.yaw) * d, yaw: B.yaw };
}

/** The view from the bench of `port`'s level: { x, y, z } where the eye is, the way it looks (`yaw`, forward = (sin, cos)) and how far down (`pitch`). `ship`: { x, z } in the level's space. */
export function viewOf(L, port, { ship, tall = false }) {
  const V = topOf(port).view, B = benchOf(L), s = Math.sin(B.yaw), c = Math.cos(B.yaw);
  const x = B.x - c * V.right - s * V.back, z = B.z + s * V.right - c * V.back, y = B.y + V.up;
  return { x, y, z, yaw: Math.atan2(ship.x - x, ship.z - z) + (tall ? 0 : V.turn), pitch: V.tip + (tall ? V.tallTip ?? 0.05 : 0) };
}

/** Sit at the top of a town's way up (`key`: town-record.js townKey): true the first time, and its record says so from then on. */
export function takeTop(state, key) {
  const R = townRecord(state, key);
  if (R.top) return false;
  return (R.top = true);
}

/** Has the keepsake at the top of a town been found (`key`: townKey)? (Saltmarsh's may be found after its mountain woke: ashore/saltmarsh-layout.js.) */
export const hasTop = (state, key) => !!state.towns?.[key]?.top;

/** What is wrong with the view from `port`'s bench: [] when it is clear of everything and shows your ship and the open sea. */
export function sitOut(L, port, { ship, tall = false }) {
  const V = viewOf(L, port, { ship, tall }), out = [], view = { colliders: L.colliders.filter((c) => c.tag !== 'rail' && c.tag !== 'air'), groundAt: (x, z) => L.groundAt(x, z), waterY: L.waterY };
  const at = `${port}${tall ? ', on a phone' : ''}`;
  if (view.colliders.some((c) => { const [b, t] = spanOf(c); return inPlan(c, V.x, V.z, 0.35) && b < V.y + 0.35 && t > V.y - 0.35; })) out.push(`${at}: the view from the bench is from inside something`);
  if (V.y < L.groundAt(V.x, V.z) + 0.5) out.push(`${at}: the view from the bench is from the ground`);
  const clear = (x, y, z) => { const d = { x: x - V.x, y: y - V.y, z: z - V.z }, l = Math.hypot(d.x, d.y, d.z); return !raycast(view, V, d, l - 3).hit; };
  if (!clear(ship.x, 5, ship.z) && !clear(ship.x, 9, ship.z)) out.push(`${at}: your ship can't be seen from the bench`);
  const off = Math.atan2(ship.x - V.x, ship.z - V.z) - V.yaw, turn = Math.abs(Math.atan2(Math.sin(off), Math.cos(off)));
  if (turn > 0.5) out.push(`${at}: your ship is ${turn.toFixed(2)} rad from the middle of the view`);
  if (!(V.pitch > 0 && V.pitch < 0.44)) out.push(`${at}: the horizon isn't in the view`);
  let sea = 0;
  for (let k = -4; k <= 4; k++) if (clear(V.x + Math.sin(V.yaw + k * 0.09) * 400, 1, V.z + Math.cos(V.yaw + k * 0.09) * 400)) sea++;
  if (sea < 5) out.push(`${at}: only ${sea} of 9 looks out from the bench reach the open sea`);
  return out;
}

/** How near the top of its way up you are in a town (0-1, for the score): as high as the bench, from the pier up, and by it: within `by` m whole, past `off` not at all (a town's own houses may stand higher; `carry` in TOPS is nearer, where the bench is close over the square). */
export function climbOf(L, pos, y = pos.y, { by = 12, off = TOPS[L?.town?.port]?.carry ?? 40 } = {}) {
  // (a plank on the beach by four posts is no top: the camp's, before its tower is begun)
  const B = L?.way?.feature === 'posts' ? null : L?.way?.bench, unit = (v) => Math.max(0, Math.min(1, v)) || 0;
  return B ? unit((y - L.spawn.y) / Math.max(1, B.y - L.spawn.y)) * unit((off - Math.hypot(pos.x - B.x, pos.z - B.z)) / (off - by)) : 0;
}
