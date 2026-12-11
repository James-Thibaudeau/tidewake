// Console helpers for walking a port's town (Phase 22.2): tidewake.debug.town(port?, at?).
// Docks at the port if you aren't there (the port screen opens as on any docking), steps ashore with the
// port screen's own "Step ashore", and can stand you at the pier, before a place's door or on the bench.
import { WALKABLE } from './towns.js';

const round = (n, p = 1) => Math.round(n * 10 ** p) / 10 ** p;
/** Where town(port, at) can stand you besides the places' ids. */
const TOWN_SPOTS = ['pier', 'top'];

/**
 * On foot in a town. port: its name or id (default Port Haven); at: 'pier' | 'top' (on the bench's spot) |
 * a place's id (shipwright | paint | chandler | board | tailor | grandma). Already walking it, town() says
 * how it stands. Async.
 */
export async function town(g, port, at) {
  const W = g.world, I = port == null ? W.home : typeof port === 'number' ? W.islands[port] : W.islands.find((J) => J.name === port);
  if (!I?.port) throw new Error(`town(${JSON.stringify(port)}): try a port that can be walked: ${[...WALKABLE].join(', ')}.`);
  if (!g.towns.canWalk(I)) return `${I.name}'s town can't be walked yet: ${[...WALKABLE].join(', ')} can.`;
  if (g.mode === 'title') throw new Error('Start a voyage first: await tidewake.debug.start().');
  const A = g.ashore;
  if (A.active && A.level?.port !== I) await A.leave();
  if (!(A.active && A.level?.port === I)) {
    if (g.mode !== 'docked' || g.dockedIsland !== I) {
      if (g.mode === 'docked') g.setSail();
      if (g.mode !== 'sailing') throw new Error(`Be at sea or docked first (the game is ${g.mode}).`);
      g.placeAtDock(I);
      g.arriveAtPort(I);
    }
    await g.towns.stepAshore();
  }
  if (!A.active || A.level?.port !== I) throw new Error('Not in the town: stepping ashore did not happen (a card open?).');
  if (g.towns.held) g.towns.closePane();
  const L = A.level, P = at === 'pier' ? L.spawn : at === 'top' ? L.way.bench : L.places.find((Q) => Q.id === at);
  if (at != null && !P) return `town(${JSON.stringify(port)}, ${JSON.stringify(at)}): try ${[...TOWN_SPOTS, ...L.places.map((Q) => Q.id)].join(', ')}.`;
  if (P) {
    A.ctl.teleport(P.x, P.y + 0.05, P.z, P.yaw);
    A.cam.snap(A.ctl, P.yaw);
    A.lastGroundY = P.y;
    A.update(0.016, { jump: 0, action: 0 });
  }
  return standing(g);
}

/** Where you are in the town, the prompt, the pane if one is open, and every place. */
function standing(g) {
  const A = g.ashore, L = A.level, p = A.ctl.pos;
  return {
    town: A.island.name, mode: g.mode, inPort: g.inPort,
    me: { x: round(p.x, 2), y: round(p.y, 2), z: round(p.z, 2), grounded: A.ctl.grounded },
    prompt: A.prompt, pane: g.towns.held ? g.ui.portTab : null,
    places: Object.fromEntries(L.places.map((Q) => [Q.id, { tab: Q.tab, far: round(Math.hypot(Q.x - p.x, Q.z - p.z)) }])),
    bench: round(Math.hypot(L.way.bench.x - p.x, L.way.bench.z - p.z)), pier: round(Math.hypot(L.spawn.x - p.x, L.spawn.z - p.z)),
  };
}
