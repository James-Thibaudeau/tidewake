// Console helpers for walking a port's town (Phase 22.2): tidewake.debug.town(port?, at?, look?).
// Docks at the port if you aren't there (the port screen opens as on any docking), steps ashore with the
// port screen's own "Step ashore", and can stand you at the pier, before a place's door, on the bench, or
// beside one of its people (22.4: 'fish', 'gossip', 'sable'…; Grandma and the keepers are at their places).
// New Saltmarsh (26.3) is walked at any of its four looks, the mountain woken if it wasn't. Its people's ids are camp-people.js's (quartermaster, gardener, elder …).
import { WALKABLE } from './towns.js';
import { NAMES } from './eruption-text.js';
import { REFUGEE_QUESTS, townStage } from './eruption-rules.js';
import { CAMP } from './camp-layout.js';
import { wake, refugees } from './debug-eruption.js';
import { townKey } from './town-record.js';
import { hasTop } from './town-tops.js';

const round = (n, p = 1) => Math.round(n * 10 ** p) / 10 ** p;
const TOWNS = [...WALKABLE, NAMES.new];
/** Where town(port, at) can stand you besides the places' ids. */
const TOWN_SPOTS = ['pier', 'top', 'sit'];

/**
 * On foot in a town. port: its name, or its id in the sea you are in (default Port Haven; out past the edge wherever you are docked, or Rowanmouth: far('dock')); at: 'pier' | 'top' (on the bench's spot) | 'sit' (sat on it: step
 * two or three seconds on for the view, the banner and, the first time, what was left there) |
 * a place's id (shipwright | paint | chandler | board | tailor | grandma) | one of its people's ids (town-people.js:
 * fish | child | basket | clock | gossip | square | sable | chips | goat …), a step and a half in front of them. Already walking it, town() says
 * how it stands. Async.
 * look: New Saltmarsh only, 0 the camp | 1 gardens and frames | 2 houses and the tower | 3 the bell: as many of the refugees' quests
 * done as bring it there (left out: as it is). The town is left and stepped into again if you were walking it at another.
 */
export async function town(g, port, at, look) {
  if (port === NAMES.new) await grown(g, look);
  else if (look != null) throw new Error(`town(port, at, look): only ${NAMES.new} has looks, 0 to ${CAMP.stages - 1}.`);
  const W = g.world, far = g.far?.world, I = port == null ? (g.far?.out ? (g.dockedIsland?.port && g.seaWorld.ports.includes(g.dockedIsland) ? g.dockedIsland : far.harbour) : W.home) : typeof port === 'number' ? g.seaWorld.islands[port] : [...W.islands, ...(far?.ports || [])].find((J) => J.name === port);
  if (!I?.port) throw new Error(`town(${JSON.stringify(port)}): try a port that can be walked: ${TOWNS.join(', ')}.`);
  if (!g.seaWorld.ports.includes(I)) return `${I.name} is in the other sea: ${far?.ports.includes(I) ? "go there first, await tidewake.debug.far('dock')" : 'come home first'}.`;
  if (!g.towns.canWalk(I)) return `${I.name}'s town can't be walked yet: ${TOWNS.join(', ')} can.`;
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
    // (up off the bench at once, or it would have you back)
    if (A.town.bench.busy) { A.town.bench.stand(); A.town.bench.k = 0; A.cam.seenK = 0; }
    A.ctl.teleport(P.x, P.y + 0.05, P.z, P.yaw);
    A.cam.snap(A.ctl, P.yaw);
    A.lastGroundY = P.y;
    A.update(0.016, { jump: 0, action: 0 });
    if (at === 'sit') A.town.bench.sit();
  }
  return standing(g);
}

/** New Saltmarsh there to be walked, at `look` (none: as far on as it is). */
async function grown(g, look) {
  const n = look == null ? null : [...Array(REFUGEE_QUESTS.length + 1).keys()].find((k) => townStage(k) === look);
  if (n === undefined) throw new Error(`town('${NAMES.new}', at, look): look is 0 to ${CAMP.stages - 1}.`);
  if (g.mode === 'title') throw new Error('Start a voyage first: await tidewake.debug.start().');
  await wake(g);
  if (n == null || (g.eruption.to.grown | 0) === look) return;
  if (g.ashore.active) await g.ashore.leave();   // (what the sea has built is lent to the walk: towns.js)
  refugees(g, n);
}

/** A step and a half in front of person `id` (behind them where they sit), facing them. */
function beside(crowd, id) {
  const N = crowd?.list.find((P) => P.id === id)?.now;
  const a = N ? N.yaw + (N.sit ? 2.2 : 0) : 0;   // (whoever sits by a fire has it before them: over their shoulder)
  return N ? { x: N.x + Math.sin(a) * 1.5, y: N.y, z: N.z + Math.cos(a) * 1.5, yaw: a + Math.PI } : null;
}

/** Where you are in the town, the prompt, the pane if one is open, every place, how far each person is ('in': indoors), and what is being said. */
function standing(g) {
  const A = g.ashore, L = A.level, p = A.ctl.pos;
  return {
    town: A.island.name, look: L.town.stage, mode: g.mode, inPort: g.inPort,
    me: { x: round(p.x, 2), y: round(p.y, 2), z: round(p.z, 2), grounded: A.ctl.grounded },
    prompt: A.prompt, pane: g.towns.held ? g.ui.portTab : null,
    places: Object.fromEntries(L.places.map((Q) => [Q.id, { tab: Q.tab, far: round(Math.hypot(Q.x - p.x, Q.z - p.z)) }])),
    people: Object.fromEntries((A.town.people.crowd?.list || []).map((P) => [P.id, P.now.out ? round(Math.hypot(P.now.x - p.x, P.now.z - p.z)) : 'in'])),
    said: document.getElementById('hail')?.classList.contains('show') ? `${document.getElementById('hailName').textContent}: ${document.getElementById('hailText').textContent}` : null,
    sat: A.town.bench.busy, top: hasTop(g.state, townKey(A.island)), record: townKey(A.island),
    bench: round(Math.hypot(L.way.bench.x - p.x, L.way.bench.z - p.z)), pier: round(Math.hypot(L.spawn.x - p.x, L.spawn.z - p.z)),
  };
}
