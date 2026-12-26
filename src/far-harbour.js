// Rowanmouth, Sable's harbor in the far sea (Phase 24.6b), as places on its island and in its
// water: its three piers (the dock's own, and one either side of it), the great gate off them
// and what of it is solid, where the Redwing lies at the third pier, the last island before the
// harbor on the way in, and the race in from it; and where Sable stands by her when you walk the town. The town itself is town-layout.js's as any port's
// (its entry in town-styles.js, PORTS); the gate's look and the house's are town-east-hill.js.
//
// Pure: no three.js and no DOM (world.js lays the far sea with it, tools/check.mjs runs it in Node).
// The numbers are FAR.roads in config.js. "Across" is the way (-sin, cos) of the dock's angle:
// to port as you sail in.
import { FAR } from './config.js';
import { headingOf } from './util.js';
import { islandHeight } from './island-forms.js';

/** The dock's own axes, in the island's space: out to sea, and across. */
function axes(I) {
  const a = I.dock.angle;
  return { out: [Math.cos(a), Math.sin(a)], across: [-Math.sin(a), Math.cos(a)] };
}
/** A place `d` out from the island's middle along the dock's line and `o` across it, in the island's space. */
function place(I, d, o) {
  const { out, across } = axes(I);
  return { x: out[0] * d + across[0] * o, z: out[1] * d + across[1] * o };
}

/**
 * The harbor's piers, the first to the third: [{ o, angle, coastR, endR, main }], each as world.js's
 * dockFor gives one, `o` across from the dock's line. The two beside it start at their own bit of shore.
 */
export function piersOf(I) {
  return FAR.roads.piers.map((o) => {
    if (!o) return { o, angle: I.dock.angle, coastR: I.dock.coastR, endR: I.dock.endR, main: true };
    let d = I.dock.coastR + 25;
    while (d > 20) { const P = place(I, d, o); if (islandHeight(I, I.x + P.x, I.z + P.z) > 0) break; d -= 1; }
    return { o, angle: I.dock.angle, coastR: d, endR: d + FAR.roads.out, main: false };
  });
}

/** The gate: its middle at the water in the island's space, the way it faces (out to sea), and its two posts. */
export function gateOf(I) {
  const G = FAR.roads.gate, d = I.dock.endR + G.past, { out } = axes(I);
  return { ...place(I, d, 0), yaw: headingOf(out[0], out[1]), half: G.half, posts: [-1, 1].map((s) => ({ ...place(I, d, s * G.half), r: G.post })) };
}

/** What of the gate a boat can hit: its two posts and nothing more, as rocks nobody draws (world.js). */
export const gateRocks = (I) => gateOf(I).posts.map((P) => ({ x: I.x + P.x, z: I.z + P.z, r: P.r * 1.3, h: 0, type: 'hidden', gate: true }));

/** Where the Redwing lies: beside the third pier, on its far side, bow to sea ({ x, z, heading }, in the sea's space). */
export function redwingBerth(I) {
  const P = piersOf(I)[2], at = place(I, P.endR - 6, P.o + 6.5), { out } = axes(I);
  return { x: I.x + at.x, z: I.z + at.z, heading: headingOf(out[0], out[1]) };
}

/** Where Sable stands when you walk the town, on the third pier abreast of the Redwing's bow, looking back along it at whoever comes ({ x, z, yaw }, in the island's space). */
export function sableStand(I) {
  const P = piersOf(I)[2], at = place(I, P.endR - 9, P.o + 1.1), { out, across } = axes(I);
  return { ...at, yaw: headingOf(-out[0] - across[0] * 0.45, -out[1] - across[1] * 0.45) };
}

/** The last island before the harbor for a ship from the way in: the nearest to the harbor of those that lie on the way (an island the far sea's dice may move, so found by this rule). */
export function lastIsland(world) {
  const H = world.harbour, W = FAR.wayIn, far = Math.hypot(W.x - H.x, W.z - H.z), ux = (W.x - H.x) / far, uz = (W.z - H.z) / far;
  let best = null, bd = Infinity;
  for (const I of world.islands) {
    if (I === H) continue;
    const dx = I.x - H.x, dz = I.z - H.z, along = dx * ux + dz * uz, off = Math.abs(dx * uz - dz * ux);
    if (along < H.bound * 2 || off > along * 0.6) continue;
    const d = Math.hypot(dx, dz);
    if (d < bd) { bd = d; best = I; }
  }
  return best;
}

/** Where Sable waits for you the first time: open water off the last island, on the harbor's side of it ({ x, z, heading }). */
export function meetingPlace(world) {
  const I = lastIsland(world), H = world.harbour, g = gateOf(H), dx = H.x + g.x - I.x, dz = H.z + g.z - I.z, n = Math.hypot(dx, dz);
  const d = I.bound + 110;
  return { x: I.x + (dx / n) * d, z: I.z + (dz / n) * d, heading: headingOf(dx, dz) };
}

/**
 * The race in from (x, z), as race.js sails one: { start, gates }. Straight for the great gate, between its posts (no
 * buoy: it is the mark itself), and in to the third pier, the last buoy off its head with room to round up in.
 */
export function raceIn(world, x, z) {
  const H = world.harbour, G = gateOf(H), P = piersOf(H)[2], gx = H.x + G.x, gz = H.z + G.z, end = place(H, P.endR + FAR.roads.finish.off, P.o);
  return {
    start: { x, z, heading: headingOf(gx - x, gz - z) },
    gates: [{ x: gx, z: gz, r: G.half - G.posts[0].r, bare: true }, { x: H.x + end.x, z: H.z + end.z, r: FAR.roads.finish.r }],
  };
}

/** The water as somebody who grew up here steers by it (race.js's helm): the great gate's posts are no reason to go round it. */
export const knownWater = (world) => ({
  heightAt: (x, z) => world.heightAt(x, z),
  rockHit: (x, z, r) => { const k = world.rockHit(x, z, r); return k && !k.gate ? k : null; },
});
