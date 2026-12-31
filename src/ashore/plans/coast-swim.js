// A waterfall you swim up (../swim.js), in place of the way up a hill's face
// (swimUp: the Falls' first): the way along the foot of the rock to it, the
// fall itself, the ledge you come out on, and a rib of rock that runs out into
// the water beside it, so that you come to it from over the stream and not
// round the pool from where you landed. It works on the kit `C` as
// coast-links.js does.
// Pure data (no three.js).
import { ASHORE } from '../../config.js';
import { cyl } from '../shapes.js';
import { swimAt, swimFrame, validateSwims } from '../swim.js';
import { GROUND } from './coast-ground.js';
import { NoRoom } from './coast.js';

const D = ASHORE.design;
// wide: how wide a fall you swim up is. land: how far in from the foot of the face you come out (m): on the ledge, clear of
// its edge. beside: how far out from the rock the way to its foot runs.
export const SWIM = { wide: 2.5, land: GROUND.face + 0.85, beside: 0.8 };
// The rib of rock: how far out from the face each of its stones stands, how wide (half) and how high it is.
const RIB = [[0.05, 0.85, 3.1], [0.95, 0.7, 2.1], [1.75, 0.78, 2.6], [2.6, 0.62, 1.6], [3.3, 0.6, 1.85]];

/**
 * Up hill `h` by the fall down its face at bearing `a` from its middle, from
 * the bank on side `bank` of it (1: further round the way bearings grow), with
 * the rib of rock on the other. P: the pool on the ledge it runs from. Returns { x, z, a, w } for the fall as it is
 * drawn: the foot of the face under its middle, and the way it faces.
 */
export function swimUp(C, h, a, bank, P) {
  const { T, B } = C, H = T.hills[h], rim = (b, out = 0) => { const r = H.Rf(b) + out; return { x: H.x + Math.cos(b) * r, z: H.z + Math.sin(b) * r }; };
  // (square to the rock under it, which need not be square to the hill's middle)
  const half = SWIM.wide / 2 / H.Rf(a), p0 = rim(a - half), p1 = rim(a + half), F = rim(a), rot = Math.atan2(p1.z - p0.z, -(p1.x - p0.x));
  const l = { id: 'w' + C.swims.length, x: F.x, z: F.z, y0: 0, y1: H.top, rot, w: SWIM.wide, top: null, way: null }, f = swimFrame(l);
  const foot = swimAt(l, 0, 0, ASHORE);
  l.y0 = T.groundAt(foot.x, foot.z);
  if (!Number.isFinite(l.y0)) throw new NoRoom('no standing under the fall');
  if (l.y1 - l.y0 > D.swim || l.y1 - l.y0 < D.swimMin) throw new NoRoom('a fall too tall or too short to swim');
  const tx = F.x - f.nx * SWIM.land, tz = F.z - f.nz * SWIM.land;
  // (how far in on the ledge its water comes from: the pool's edge)
  l.back = Math.hypot(P.x - F.x, P.z - F.z) - P.r + 0.35;
  P.out = Math.atan2(F.z - P.z, F.x - P.x);
  l.top = { x: tx, y: T.groundAt(tx, tz), z: tz };
  if (C.blocked(tx, tz)) throw new NoRoom('nowhere to come out of the water');
  // the rib, on the side you landed on
  const o = -bank * (SWIM.wide / 2 + 0.95), rocks = RIB.map(([out, r, top], i) => ({ x: F.x + f.nx * out - f.rx * (o - bank * 0.3 * (i % 2)), z: F.z + f.nz * out - f.rz * (o - bank * 0.3 * (i % 2)), r, top }));
  // the way to its foot: along the rock from the first open ground round it
  for (let b = 0.1; b < 1.6; b += 0.05) {
    const p = rim(a + bank * b, 1.25);
    if (!T.walkable(p.x, p.z, -1) || C.blocked(p.x, p.z) || !T.path(C.pos, p, { on: C.on, blocked: C.blocked })) continue;
    const way = [[p.x, p.z]], n = Math.max(2, Math.ceil((b * H.Rf(a)) / 1.4));
    for (let i = 1; i < n; i++) { const q = rim(a + bank * b * (1 - i / n), SWIM.beside); way.push([q.x, q.z]); }
    way.push([foot.x + f.nx * 0.25, foot.z + f.nz * 0.25]);
    l.way = way;
    const solid = rocks.map((k) => cyl(k.x, k.z, k.r, -3, k.top, 'stone'));
    const v = validateSwims({ colliders: [...B.colliders, ...solid], swims: [l], groundAt: T.groundAt, groundTag: T.groundTag, waterY: 0 }, ASHORE);
    if (v.errors.length) throw new NoRoom(v.errors[0].replace(/^swim \w+: /, 'the fall: '));
    C.walkTo(p);
    C.swims.push(l);
    B.colliders.push(...solid);
    l.rib = rocks;
    C.paths.push(way);
    way.forEach(([x, z], i) => { if (i && i % 2 === 0 && i < way.length - 1) B.coinAt(x, T.groundAt(x, z), z, 1); });
    B.route.push({ type: 'ground', x: l.top.x, z: l.top.z, y: l.top.y, edge: 'swim', swim: l.id });
    B.modules.push({ type: 'swim' });
    B.keepOut.push([foot.x, foot.z, 3.2], [l.top.x, l.top.z, 1.8]);
    C.pos = { x: l.top.x, z: l.top.z };
    C.on = h;
    return { x: F.x, z: F.z, a: Math.atan2(f.nz, f.nx), w: SWIM.wide };
  }
  throw new NoRoom('no way to the foot of the fall');
}
