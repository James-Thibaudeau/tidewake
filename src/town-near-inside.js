// The inside of a building you go up (Phase 24.7: Lionhead's pagoda), as triangles: its floors, the two flights a
// storey, the rail between them, the walls and the red posts behind, and a paper lamp on every way up, from the
// way's own pieces (ashore/town-ways.js pagodaWay), so what you see is what you walk on. A storey after another,
// so that all of it up to where you are can be drawn and nothing over your head (ashore/town-inside.js draws it, and
// cuts the building itself open at the same floor). Its walls face in and its front has none: it is looked into from there.
// It is lamplit whatever the hour: each corner is as light as the lamp by it makes it, and nothing else lights it.
//   meshInside(level, { low })  { position, normal, color, surf, turn, triangles, ends: how many corners there are up to and with each storey }
// Pure: no three.js, no DOM.
import { batch, emit, hexColor } from './town-shapes.js';
import { DOORWAY } from './town-east-villages.js';
import { made, madeColor } from './town-made.js';

const PLASTER = '#f3e6cc', BOARD = '#a8764a', TREAD = '#c08e5c', LACQUER = '#c23b2c', RAIL = '#8f3a2a', PAPER = '#fff0c4', CAP = '#4a3226', WELL = '#3b2a20';
const MADE = { [PLASTER]: 'plaster', [BOARD]: 'wood', [TREAD]: 'wood', [LACQUER]: 'planed', [RAIL]: 'spar', [CAP]: 'spar' };   // (what they are made of: town-made.js; the lamps and the dark of the well are plain)
const POST = 0.16, BAR = 0.08, HIGH = 0.95, THICK = 0.2;
// how light it is: as its faces lie (up, to the front, aside, under), and by how near the lamp is
const LIE = { up: 1, front: 0.86, side: 0.74, under: 0.42 }, FAR = 0.62, NEAR = 0.5, FALL = 2.4;

/** The colour of a corner at p (the building's space) with normal n, painted c, by a lamp at `lamp`. */
function shade(c, p, n, lamp) {
  if (c === LAMP) return [1, 0.86, 0.56];
  const lie = n[1] > 0.5 ? LIE.up : n[1] < -0.5 ? LIE.under : Math.abs(n[2]) > 0.5 ? LIE.front : LIE.side;
  const k = lie * (FAR + NEAR * Math.exp(-Math.hypot(p[0] - lamp[0], p[1] - lamp[1], p[2] - lamp[2]) / FALL));
  return [Math.min(1, c[0] * k), Math.min(1, c[1] * k * 0.95), Math.min(1, c[2] * k * 0.86)];
}
const LAMP = [1, 1, 1];

/** Storey i's parts, in town-styles.js's notation: from its floor up to the floor of the next. */
function storeyParts(W, i, low) {
  const S = W.storeys[i], U = W.storeys[i + 1], K = W.flights[i], parts = [], top = !U, r = S.in, H = (top ? S.eave : U.y) - S.y;
  // its walls, looked at from inside, and the wall's red foot
  const D = DOORWAY.side, right = (z0, z1, y0, y1) => ['face', PLASTER, [r, y0, z0], [r, y0, z1], [r, y1, z1], [r, y1, z0]];
  parts.push(['face', PLASTER, [-r, S.y, -r], [r, S.y, -r], [r, S.y + H, -r], [-r, S.y + H, -r]], ['face', PLASTER, [-r, S.y, r], [-r, S.y, -r], [-r, S.y + H, -r], [-r, S.y + H, r]]);
  if (top) {
    // (the one with the doorway onto the gallery is seen from out there too)
    for (const [z0, z1, y0] of [[-r, -D[0], S.y], [D[0], r, S.y], [-D[0], D[0], S.y + D[1]]]) parts.push(right(z0, z1, y0, S.y + H), ['quad', PLASTER, z1 - z0, S.y + H - y0, 'r', r + 0.06, y0, (z0 + z1) / 2]);
  }
  else parts.push(right(-r, r, S.y, S.y + H));
  parts.push(['quad', LACQUER, 2 * r, 0.14, 'f', 0, S.y + H * 0.55, -r + 0.02]);
  for (const e of [-1, 1]) parts.push(['box', LACQUER, POST, H, POST, e * (r - POST / 2), S.y, -r + POST / 2, 'btu' + (e < 0 ? 'l' : 'r')], ['box', LACQUER, POST, H, POST, e * (r - POST / 2), S.y, r - POST / 2, 'tu' + (low ? 'b' : '')]);
  // its floor, on the ground; higher up the well you came up by, dark (the storey under it has a lid on: its walls are a box)
  if (!i) parts.push(['quad', BOARD, 2 * r, 2 * r, 'u', 0, S.y + 0.02, 0]);
  else { const B = W.storeys[i - 1]; parts.push(['quad', WELL, 2 * r, 2 * r, 'u', 0, Math.min(S.y - THICK - 0.02, B.y + B.h + 0.14), 0]); }
  if (top) {
    // the light's own lamp, over the well of the stair
    const b = W.top;
    parts.push(['box', BOARD, b.x1 - b.x0, THICK, r, (b.x0 + b.x1) / 2, S.y - THICK, -r / 2, 'rb'], ...bar([b.x0, S.y, 0], [b.x1 - 0.3, S.y, 0], low), ...bar([b.x0, S.y, -r], [b.x0, S.y, 0], low));
    parts.push(...lamp(-0.55, S.y + 0.75, 0.75, 1.5), ['box', CAP, 0.05, H - 1.9, 0.05, -0.55, S.y + 1.85, 0.75, 'tu']);
    return { parts, lamp: [-0.55, S.y + 1.3, 0.75] };
  }
  const { a, tl, n, dy, front, mid } = K, tread = (x, z0, z1, y, bare) => parts.push(['box', TREAD, tl, THICK, z1 - z0, x, y - THICK, (z0 + z1) / 2, bare]);
  for (let j = 1; j < n; j++) tread(a - tl * (j - 0.5), -r, 0, S.y + dy * j, 'bl');
  parts.push(['box', BOARD, r - a, THICK, r + front, -(r + a) / 2, mid - THICK, (front - r) / 2, 'bl']);
  for (let j = 1; j < n; j++) tread(-a + tl * (j - 0.5), 0, front, mid + dy * j, 'br');
  parts.push(['box', BOARD, U.in - a, THICK, 2 * U.in, (U.in + a) / 2, U.y - THICK, 0, 'br']);
  // the rail between the flights, and on the ground the front one's other side
  parts.push(...bar([a - tl, S.y + dy, 0], [-a + tl, mid - dy, 0], low), ...bar([-a + tl, mid + dy, 0.02], [a - tl, U.y - dy, 0.02], low));
  if (!i) parts.push(...bar([-r, mid, front], [-a, mid, front], low), ...bar([-a, mid, front], [a, U.y, front], low), ...bar([a, U.y, front], [a, U.y, U.in], low));
  // a lamp on every flight, on the wall in the corner where it turns; but on the fourth it hangs over the middle of the landing, low (everybody hits it)
  const low4 = i === W.flights.length - 1, lx = low4 ? -(r + a) / 2 : -r + 0.24, ly = mid + (low4 ? 1.42 : 1.05), lz = low4 ? -0.1 : -r + 0.24;
  parts.push(...lamp(lx, ly, lz, 1));
  return { parts, lamp: [lx, ly + 0.2, lz] };
}

const lamp = (x, y, z, k) => [['box', CAP, 0.26 * k, 0.06, 0.26 * k, x, y + 0.46 * k, z], ['box', PAPER, 0.38 * k, 0.46 * k, 0.38 * k, x, y, z, 't'], ['box', CAP, 0.26 * k, 0.05, 0.26 * k, x, y - 0.05, z, 't']];

/** A rail from p to q (the feet of it), level or sloped, along x or z: a bar at waist height, and posts. */
function bar(p, q, low) {
  const out = [], along = Math.abs(q[0] - p[0]) > Math.abs(q[2] - p[2]), [s, e] = along === (p[0] < q[0]) || (!along && p[2] < q[2]) ? [p, q] : [q, p], t = BAR / 2;
  const at = (c, dy, o) => (along ? [c[0], c[1] + dy, c[2] + o] : [c[0] + o, c[1] + dy, c[2]]);
  // (its front, or its right side, and its top)
  if (along) out.push(['face', RAIL, at(s, HIGH - BAR, t), at(e, HIGH - BAR, t), at(e, HIGH, t), at(s, HIGH, t)], ['face', RAIL, at(s, HIGH, t), at(e, HIGH, t), at(e, HIGH, -t), at(s, HIGH, -t)]);
  else out.push(['face', RAIL, at(e, HIGH - BAR, t), at(s, HIGH - BAR, t), at(s, HIGH, t), at(e, HIGH, t)], ['face', RAIL, at(s, HIGH, -t), at(e, HIGH, -t), at(e, HIGH, t), at(s, HIGH, t)]);
  for (const c of [s, e]) out.push(['box', RAIL, BAR, HIGH, BAR, c[0], c[1], c[2], 'tub' + (low ? 'l' : '')]);
  return out;
}

export function meshInside(level, { low = false } = {}) {
  const W = level.inside, F = W.frame, B = batch(), ends = [], c = Math.cos(F.yaw), s = Math.sin(F.yaw), paint = (slot) => (slot === PAPER ? LAMP : MADE[slot] ? madeColor(hexColor(slot), made(MADE[slot])) : hexColor(slot));
  W.storeys.forEach((_, i) => {
    const { parts, lamp: L } = storeyParts(W, i, low);
    // (shaded in the building's own space, then stood where it is)
    const put = { put: (x, y, z, nx, ny, nz, col) => B.put(F.x + x * c + z * s, F.floor + y, F.z - x * s + z * c, nx * c + nz * s, ny, -nx * s + nz * c, shade(col, [x, y, z], [nx, ny, nz], L)), of: (surf) => B.of(surf, F.yaw) };
    emit(put, { x: 0, y: 0, z: 0, yaw: 0 }, parts, paint);
    ends.push(B.triangles * 3);
  });
  return { ...B.done(), ends };
}
