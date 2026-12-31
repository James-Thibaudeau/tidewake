// The caves a plan lays under its hills (../caves.js): one right through a
// ring to the hole in its middle (caveThrough: a Sinkhole's way in), which
// works on the kit `C` as coast-links.js does: it goes on from where the walk
// has got to, and leaves you on the other side; and a hollow in the rock
// behind a waterfall, off the way, with gold in it (caveBehind: the Falls').
// Pure data (no three.js).
import { lerp, smoothstep, TAU } from '../../util.js';
import { CAVE, caveColliders, caveAt, caveDist, openWall } from '../caves.js';
import { GROUND } from './coast-ground.js';
import { NoRoom } from './coast.js';

const MOUTH = 1.9;   // m from a mouth to where you stand before it
const CHAMBER = 13;  // m of cave to a chamber

/**
 * Cave `c` made solid: its walls and ceiling, and its mouths cut out of the
 * walls of the hill it runs under.
 */
function hollow(C, c) {
  const { T, B } = C, H = T.hills[c.hill], cut = [];
  for (let w of B.colliders) {
    // (the walls of a hill standing on this one run down through it: over the cave, only as far as its roof)
    const y0 = w.c?.[1] - w.h?.[1], lift = c.top + 0.02;
    if (w.hill && w.c[1] + w.h[1] > H.top + 0.01 && y0 < lift && w.h[0] < 6 && [-1, -0.5, 0, 0.5, 1].some((u) => caveDist(c, w.c[0] + Math.cos(w.rot) * w.h[0] * u, w.c[2] - Math.sin(w.rot) * w.h[0] * u) < 1.2)) {
      const y1 = w.c[1] + w.h[1];
      w = { ...w, c: [w.c[0], (lift + y1) / 2, w.c[2]], h: [w.h[0], (y1 - lift) / 2, w.h[2]] };
    }
    // (only that hill's own walls: they stand 0.3 m in from its foot, and are as high as it is)
    const own = w.hill && Math.abs(w.c[1] + w.h[1] - H.top) < 0.01 && Math.abs(T.within(H, w.c[0], w.c[2]) + 0.3) < 0.6;
    cut.push(...(own ? openWall(w, c) : [w]));
  }
  B.colliders.splice(0, B.colliders.length, ...cut, ...caveColliders(T, c));
  C.caves.push(c);
}

/** A lantern in cave c, `s` m along it, against its wall on side `side`. */
function lamp(C, c, s, side) {
  const p = caveAt(c, s), off = p.w * 0.74, x = p.x - p.tz * off * side, z = p.z + p.tx * off * side;
  C.B.cp(x, C.T.groundAt(x, z, c.y + 0.5), z, { cave: c.id });
}

/**
 * Through ring `h` from the ground outside it, where you stand, to the floor
 * of its hole: a passage that winds a little, so you don't see one end from
 * the other, and opens out into a chamber every so often, with a lantern in
 * the first. It goes in where the ring is thin and it isn't far to walk.
 * NoRoom where no way through is short enough, or its mouths have no room.
 */
export function caveThrough(C, h) {
  const { T, B, rng } = C, H = T.hills[h], a0 = Math.atan2(C.pos.z - H.z, C.pos.x - H.x);
  const thick = (a) => H.Rf(a) - H.Rhf(a), at = (r, a) => ({ x: H.x + Math.cos(a) * r, z: H.z + Math.sin(a) * r });
  const offs = Array.from({ length: 19 }, (_, i) => (i - 9) * 0.15).sort((a, b) => thick(a0 + a) + Math.abs(a) * 9 - thick(a0 + b) - Math.abs(b) * 9);
  const flip = rng() < 0.5 ? 1 : -1, tall = Math.min(CAVE.tall, H.top - GROUND.plainHi - CAVE.roof - 0.35);
  for (const off of offs) for (const turn of [flip, -flip]) {
    const a = a0 + off, long = thick(a) + 1.2, n = Math.max(1, Math.round(long / CHAMBER)), line = [];
    if (long > CAVE.longest - 3 || long < 6) continue;
    // (out from the hole's edge, bent to one side and the other, straight at its mouths)
    const bend = Math.min(2.6, long * 0.13), m = Math.ceil(long / 1.2);
    for (let i = 0; i <= m; i++) {
      const t = i / m, r = H.Rf(a) + 0.6 - long * t, side = turn * bend * Math.sin(TAU * t * Math.max(1, n / 2)) * smoothstep(0, 0.22, t) * smoothstep(1, 0.78, t);
      // (a chamber in the middle of each stretch, opening out by degrees; none by a mouth)
      const s = long * t, by = Math.min(s, long - s), off0 = Math.min(...Array.from({ length: n }, (_, k) => Math.abs(s - (long * (k + 0.5)) / n)));
      const p = at(r, a + side / Math.max(8, r));
      line.push({ ...p, w: lerp(CAVE.half, CAVE.room, smoothstep(5.2, 0.6, off0) * smoothstep(2, 6.5, by)) });
    }
    const out = at(H.Rf(a) + MOUTH, a), inn = at(H.Rhf(a) - MOUTH, a);
    if (T.levelAt(out.x, out.z) !== -1 || T.d(out.x, out.z) < GROUND.shore || T.levelAt(inn.x, inn.z) !== -1 || T.byFace(out.x, out.z, 0.9) || T.byFace(inn.x, inn.z, 0.9) || C.blocked(out.x, out.z)) continue;
    // (square to the rock at both its mouths, and nothing else standing over it)
    const slant = (rf) => Math.abs(rf(a + 0.08) - rf(a - 0.08)) / (0.16 * rf(a));
    if (slant(H.Rf) > 0.45 || slant(H.Rhf) > 0.45 || T.hills.some((K, i) => i !== h && line.some((p) => T.within(K, p.x, p.z) > -T.W - p.w - 0.6))) continue;
    if (!T.path(C.pos, out, { on: -1, blocked: C.blocked })) continue;
    C.walkTo(out);
    const c = T.addCave(h, line, { tall });
    hollow(C, c);
    walkThrough(C, c, inn);
    lamp(C, c, c.len * (n === 1 ? 0.5 : 0.5 / n), turn);
    for (const p of [out, inn]) B.keepOut.push([p.x, p.z, 2.6]);
    B.modules.push({ type: 'cave' });
    return c;
  }
  throw new NoRoom('no room for a cave');
}

// A cave behind a fall: half as wide at its mouth as the water in front of it, how far in its chamber is and how wide
// (half), and how far down from the top of its hill its ceiling must stay, where a pool may be sunk in that (m).
const BEHIND = { half: 1.2, in: 3.1, room: 1.9, under: 1 };
/** How tall the wall a cave goes behind the fall of should be (m): [least, most]. */
export const BEHIND_WALL = [3.5, 3.8];

/**
 * A hollow in hill `h`'s face behind the waterfall at bearing `a` from its
 * middle: a short way in, and a round chamber at the end with gold in it. You
 * are on the ledge below, and go in through the pool P the fall drops into.
 * `deep`: how deep a pool may be sunk in the hill's top over it. Returns the
 * cave, or null where it has no room (then nothing is laid).
 */
export function caveBehind(C, h, a, P, { deep = 0 } = {}) {
  const { T, B, rng, diff, size } = C, H = T.hills[h], at = (r) => ({ x: H.x + Math.cos(a) * r, z: H.z + Math.sin(a) * r }), R = H.Rf(a);
  const line = [[0.5, BEHIND.half], [-0.8, BEHIND.half], [-1.6, BEHIND.half + 0.15], [-BEHIND.in, BEHIND.room], [-BEHIND.in - 0.8, BEHIND.room]].map(([r, w]) => ({ ...at(R + r), w }));
  const e = line[line.length - 1], floor = Math.max(...line.map((p) => T.heightUnder(p.x, p.z, h))), tall = Math.min(2.75, H.top - floor - Math.max(BEHIND.under - 0.35, deep + 0.32));
  if (tall < CAVE.low) return null;
  // (rock all round its far end, and nothing laid in front of it)
  for (let k = 0; k < 12; k++) { const b = (k / 12) * Math.PI * 2; if (T.within(H, e.x + Math.cos(b) * (BEHIND.room + 0.5), e.z + Math.sin(b) * (BEHIND.room + 0.5)) < 0.2) return null; }
  const m = at(R + 1.2);
  // (a way along the ledge to one side of the pool)
  const way = [1, -1].map((s) => { const p = { x: P.x - Math.sin(a) * s * (P.r + 0.8), z: P.z + Math.cos(a) * s * (P.r + 0.8) }; return T.walkable(p.x, p.z, C.on) && !C.blocked(p.x, p.z) ? T.path(C.pos, p, { on: C.on, blocked: C.blocked }) : null; }).filter(Boolean).sort((p, q) => p.length - q.length)[0];
  if (!way) return null;
  if (B.pieces.some((p) => Math.hypot(p.cx - m.x, p.cz - m.z) < (p.r || Math.hypot(p.hx, p.hz)) + 1.6)) return null;
  const c = T.addCave(h, line, { tall, blind: true, over: H.top - deep });
  hollow(C, c);
  const y = (x, z) => T.groundAt(x, z, c.y + 0.5), out = Math.atan2(-Math.sin(a), -Math.cos(a)), back = { x: e.x + Math.sin(out) * 0.9, z: e.z + Math.cos(out) * 0.9 };
  B.caches.push({ id: 'g1', x: back.x, y: y(back.x, back.z), z: back.z, value: Math.round(30 + rng() * 25 + diff * 20 + size * 5) });
  for (const [r, u] of [[-0.6, 0], [-1.9, 0], [-BEHIND.in, 1.05], [-BEHIND.in, -1.05]]) { const p = at(R + r), x = p.x - Math.sin(a) * u, z = p.z + Math.cos(a) * u; B.coinAt(x, y(x, z), z, 1); }
  B.keepOut.push([m.x, m.z, 2.2]);
  C.paths.push(way);
  B.modules.push({ type: 'cave' });
  return c;
}

/** The walk through cave c from its first mouth, where you stand, to `to` beyond the other: down its middle, with coins on the way. */
function walkThrough(C, c, to) {
  const { T, B } = C, way = [[C.pos.x, C.pos.z]];
  for (let s = 1.2; s < c.len - 0.6; s += 1.5) {
    const p = caveAt(c, s), i = way.length;
    way.push([p.x, p.z]);
    if (i % 3 === 2) B.coinAt(p.x, T.groundAt(p.x, p.z, c.y + 0.5), p.z, p.w > 2.2 ? 2 : 1);
  }
  way.push([to.x, to.z]);
  // (how high you are on it: under the hill, not on top of it)
  way.y = c.y + 0.5;
  B.walks.push(way); C.surfaces.push(NaN); // (NaN: on no surface anything else is laid from)
  B.route.push(B.groundNode(to.x, to.z));
  C.pos = { x: to.x, z: to.z };
}
