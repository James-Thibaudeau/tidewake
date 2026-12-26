// The lip of the Deep (Phase 23.7): the edge of Sable's trench, laid out by
// hand, the same every time. There is nothing to do here and nothing to take:
// no chest, no coins (`bare` in DIVE.kinds). You walk out over the sand between
// tall rocks, over two cracks, the first of the dark, to where the sea floor
// stops; and from the end of the tongue of rock that juts out over it you look
// down. In plan the anchor line is at 0, 0 and the cliff runs across, z = lipAt(x).
//
//   level.deep    { lipAt(x), end (where you stand to look), stacks }
//   level.eye     what is down there: its card (dive-life.js puts it on the
//                 site, dive-creatures.js opens it), seen from `watch`
//
// Past the edge there is no ground at all. Whoever steps off sinks out of the
// hose's depth and is set back at the bell by the lip, as down a crack.
// Pure data (no three.js), so tools/check.mjs lays it out and walks it in Node.
import { noise2 } from '../util.js';
import { cyl } from './shapes.js';
import { resetPieceIds } from './stairs.js';
import { DIVE } from '../config.js';
import { startSite, seaFloor, gearOf, toFloor, hangBells } from './dive-bits.js';

/** The lip's sizes (m): the cliff's line, the tongue, and how far out and down the eye is. */
export const LIP = { z: 45, tongue: 6, wide: 4.5, end: 1.2, eye: { out: 17, down: 17, size: 1.75 } };

/** Lay out the lip of the Deep for site `s` (dive-rules.js). */
export function layoutDeep(s) {
  resetPieceIds();
  const T = seaFloor(s), G = gearOf(s.tier), seed = s.seed % 65521, floor = T.groundAt;
  const lipAt = (x) => LIP.z + noise2(x * 0.05, 3.7, seed) * 3 * Math.min(1, Math.abs(x) / 12) + noise2(x * 0.31, 9.1, seed) * 0.5 + LIP.tongue * Math.exp(-((x / LIP.wide) ** 2));
  T.groundAt = T.heightAt = (x, z) => (z > lipAt(x) ? -Infinity : floor(x, z));
  T.groundTag = (x, z) => (z > lipAt(x) - 5 ? 'stone' : 'sand');
  const B = startSite(T), C = { s, T, B, G, x: 0, z: 0 }, R = B.route;
  // a crack across the way, `w` m wide, going on from where the way is towards (dx, dz)
  const crack = (dx, dz, w, len) => {
    const x0 = C.x, z0 = C.z, mid = 1.3 + w / 2;
    toFloor(C, x0 + dx * 0.9, z0 + dz * 0.9);
    T.cracks.push({ x: x0 + dx * mid, z: z0 + dz * mid, dx, dz, half: w / 2, len });
    toFloor(C, x0 + dx * (1.7 + w), z0 + dz * (1.7 + w), 'jump', { crack: true });
    toFloor(C, x0 + dx * (w + 3.4), z0 + dz * (w + 3.4));
  };
  R.push(B.groundNode(0, 0, 'walk'));
  toFloor(C, -4, 8);
  crack(0, 1, 1.3, 6);
  toFloor(C, -3, 20);
  const half = R.length - 1;
  toFloor(C, 1.5, 26);
  crack(0, 1, 1.6, 8);
  toFloor(C, 0, 38.5);
  const near = R.length - 1, end = { x: 0, z: lipAt(0) - LIP.end };
  toFloor(C, end.x, end.z);
  hangBells(C, [half, near]);

  // tall rocks either side, closing in towards the edge, the last two a gate onto the tongue
  const stacks = [[-9, 5, 1.6, 4], [6, 9, 1.8, 6], [-10.5, 16, 2.2, 8], [4.5, 18, 1.5, 5], [-8, 26, 1.8, 7], [8.5, 25, 2.4, 10], [-6, 35.5, 1.7, 9], [6.5, 35, 1.9, 7.5], [-17, 31, 2.8, 12], [18, 34, 2.6, 9], [14, 14, 2, 5], [-20, 10, 2.4, 6]]
    .map(([x, z, r, h]) => ({ x, z, r, h, y: T.groundAt(x, z) }));
  for (const k of stacks) { const c = cyl(k.x, k.z, k.r, k.y - 0.8, k.y + k.h, 'stone'); c.made = true; B.colliders.push(c); }
  B.modules.push({ type: 'cracks' }, { type: 'lip' });

  const y = T.groundAt(0, 0), last = R[R.length - 1], E = LIP.eye;
  const eye = { id: 'eye', kind: 'eye', deep: true, once: true, x: 0, y: last.y - E.down, z: last.z + E.out, gy: last.y, yaw: Math.PI, w: E.size, watch: { x: last.x, z: last.z, r: DIVE.life.near.eye }, from: { x: last.x, y: last.y, z: last.z }, at: R.length - 1 };
  return {
    site: s, kind: s.kind, tier: s.tier, depth: s.depth, T, groundAt: T.groundAt, groundTag: T.groundTag, waterY: -Infinity,
    colliders: B.colliders, pieces: B.pieces, route: R, branches: [], coins: [], chests: [], chest: null, bells: C.bells, checkpoints: C.bells,
    ladders: [], vents: [], gusts: [], crumbles: [], cracks: T.cracks, floes: [], hull: [], berg: null, bare: true,
    modules: B.modules, keepOut: B.keepOut, line: { x: 0, y, z: 0 }, spawn: { x: 0, y, z: 0, yaw: 0 }, exit: { x: 0, y, z: 0, r: 1.2 },
    vault: null, hose: { reach: G.reach, depth: G.depth }, bounds: { r: G.reach }, deep: { lipAt, end: { x: last.x, y: last.y, z: last.z }, stacks }, eye,
  };
}
