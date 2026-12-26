// Console helpers for walking a port's town (Phase 22.2): tidewake.debug.town(port?, at?).
// Docks at the port if you aren't there (the port screen opens as on any docking), steps ashore with the
// port screen's own "Step ashore", and can stand you at the pier, before a place's door, on the bench, or
// beside one of its people (22.4: 'fish', 'gossip', 'sable'…; Grandma and the keepers are at their places).
import { WALKABLE } from './towns.js';
import { townKey } from './town-record.js';
import { hasTop } from './town-tops.js';

const round = (n, p = 1) => Math.round(n * 10 ** p) / 10 ** p;
/** Where town(port, at) can stand you besides the places' ids. */
const TOWN_SPOTS = ['pier', 'top', 'sit'];

/**
 * On foot in a town. port: its name, or its id in the sea you are in (default Port Haven; out past the edge wherever you are docked, or Rowanmouth: far('dock')); at: 'pier' | 'top' (on the bench's spot) | 'sit' (sat on it: step
 * two or three seconds on for the view, the banner and, the first time, what was left there) |
 * a place's id (shipwright | paint | chandler | board | tailor | grandma) | one of its people's ids (town-people.js:
 * fish | child | basket | clock | gossip | square | sable | chips | goat …), a step and a half in front of them. Already walking it, town() says
 * how it stands. Async.
 */
export async function town(g, port, at) {
  const W = g.world, far = g.far?.world, I = port == null ? (g.far?.out ? (g.dockedIsland?.port && g.seaWorld.ports.includes(g.dockedIsland) ? g.dockedIsland : far.harbour) : W.home) : typeof port === 'number' ? g.seaWorld.islands[port] : [...W.islands, ...(far?.ports || [])].find((J) => J.name === port);
  if (!I?.port) throw new Error(`town(${JSON.stringify(port)}): try a port that can be walked: ${[...WALKABLE].join(', ')}.`);
  if (!g.seaWorld.ports.includes(I)) return `${I.name} is in the other sea: ${far?.ports.includes(I) ? "go there first, await tidewake.debug.far('dock')" : 'come home first'}.`;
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
  const L = A.level, P = at === 'pier' ? L.spawn : at === 'top' || at === 'sit' ? L.way.bench : L.places.find((Q) => Q.id === at) || beside(A.town.people.crowd, at);
  if (at != null && !P) return `town(${JSON.stringify(port)}, ${JSON.stringify(at)}): try ${[...TOWN_SPOTS, ...L.places.map((Q) => Q.id), ...(A.town.people.crowd?.list || []).filter((Q) => Q.kind !== 'keeper').map((Q) => Q.id)].join(', ')}.`;
  if (P) {
    A.ctl.teleport(P.x, P.y + 0.05, P.z, P.yaw);
    A.cam.snap(A.ctl, P.yaw);
    A.lastGroundY = P.y;
    A.update(0.016, { jump: 0, action: 0 });
    if (at === 'sit') A.town.bench.sit();
  }
  return standing(g);
}

/** A step and a half in front of person `id`, facing them. */
function beside(crowd, id) {
  const N = crowd?.list.find((P) => P.id === id)?.now;
  return N ? { x: N.x + Math.sin(N.yaw) * 1.5, y: N.y, z: N.z + Math.cos(N.yaw) * 1.5, yaw: N.yaw + Math.PI } : null;
}

/** Where you are in the town, the prompt, the pane if one is open, every place, how far each person is ('in': indoors), and what is being said. */
function standing(g) {
  const A = g.ashore, L = A.level, p = A.ctl.pos;
  return {
    town: A.island.name, mode: g.mode, inPort: g.inPort,
    me: { x: round(p.x, 2), y: round(p.y, 2), z: round(p.z, 2), grounded: A.ctl.grounded },
    prompt: A.prompt, pane: g.towns.held ? g.ui.portTab : null,
    places: Object.fromEntries(L.places.map((Q) => [Q.id, { tab: Q.tab, far: round(Math.hypot(Q.x - p.x, Q.z - p.z)) }])),
    people: Object.fromEntries((A.town.people.crowd?.list || []).map((P) => [P.id, P.now.out ? round(Math.hypot(P.now.x - p.x, P.now.z - p.z)) : 'in'])),
    said: document.getElementById('hail')?.classList.contains('show') ? `${document.getElementById('hailName').textContent}: ${document.getElementById('hailText').textContent}` : null,
    sat: A.town.bench.busy, top: hasTop(g.state, townKey(A.island)), record: townKey(A.island),
    bench: round(Math.hypot(L.way.bench.x - p.x, L.way.bench.z - p.z)), pier: round(Math.hypot(L.spawn.x - p.x, L.spawn.z - p.z)),
  };
}
