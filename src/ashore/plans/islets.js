// The Islets plan (Phase 18): a cluster of small islands, hopped from one to
// the next across the shallows, the highest last. You land on one islet and
// cross to its neighbour (a footbridge near home; stepping stones, planks,
// stacks, tide pools or ice floes further out), and on by the shortest
// crossings to the islet with the most room, where a hill and its crown are
// climbed to the summit. On an island about boulders, the first crossing with
// room for it is a boulder bridge between two quays, and where none has, the
// crown is a step a boulder is pushed to (coast-boulders.js); away from home an
// island about vines may have a boulder after them, and one whose boulder is a
// bridge vines over the crossings after it (18.5c). The chest's tree and the second pile of gold are on
// islets you pass through, off the way. Where the islets have all run
// together into one, it is one walk and one hill.
// Pure data (no three.js); what it shares with the other coast plans is in
// coast.js, coast-links.js and coast-ground.js.
import { coastPlan, NoRoom } from './coast.js';
import { cross } from './coast-links.js';
import { crownOrStep } from './coast-boulders.js';
import { STAIRS } from '../stairs.js';

const MODULES = [...Object.keys(STAIRS).map((k) => 'stair:' + k), 'vista', 'summit', 'gust', 'cache', 'branch:lookoutTree', 'branch:lookoutSpire', 'branch:lookoutPalm', 'branch:lookoutPine', 'cross:bridge', 'cross:ropeBridge', 'cross:stones', 'cross:pools', 'cross:log', 'cross:planks', 'cross:stacks', 'cross:floes', 'vine', 'boulder'];
// R: the widest the hill may be; rise: how much taller it is than a first rock face; crown: how tall the crown on it is; reach: the longest crossing (m)
const DIALS = { easy: { R: 14, rise: 1, crown: 3 }, medium: { R: 13, rise: 1.15, crown: 4.2 }, hard: { R: 12.5, rise: 1.3, crown: 5.2 } };
const REACH = 30;

function build(C) {
  const { T, tier, size } = C, easy = tier === 'easy', K = DIALS[tier];
  const lands = T.lands(40), start = lands.of(C.spawn.x, C.spawn.z), N = lands.list.length;
  if (start < 0) throw new NoRoom('landed on a sandbank');
  // the shortest crossing between each pair of islets
  const gaps = Array.from({ length: N }, () => Array(N).fill(null));
  for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) {
    let best = REACH, pair = null;
    for (const p of lands.list[a].edge) for (const q of lands.list[b].edge) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < best) { best = d; pair = [p, q]; } }
    if (pair) { gaps[a][b] = { d: best, from: { x: pair[0][0], z: pair[0][1] }, to: { x: pair[1][0], z: pair[1][1] } }; gaps[b][a] = { d: best, from: gaps[a][b].to, to: gaps[a][b].from }; }
  }
  // by many short crossings rather than one long one, to the islet with the most room that can be reached
  const cost = Array(N).fill(Infinity), prev = Array(N).fill(-1), done = new Set();
  cost[start] = 0;
  for (;;) {
    let u = -1;
    for (let i = 0; i < N; i++) if (!done.has(i) && cost[i] < Infinity && (u < 0 || cost[i] < cost[u])) u = i;
    if (u < 0) break;
    done.add(u);
    for (let v = 0; v < N; v++) if (gaps[u][v] && cost[u] + gaps[u][v].d ** 2 < cost[v]) { cost[v] = cost[u] + gaps[u][v].d ** 2; prev[v] = u; }
  }
  let goal = start;
  for (let i = 0; i < N; i++) if (cost[i] < Infinity && i !== start && (goal === start || lands.list[i].deep > lands.list[goal].deep)) goal = i;
  if (lands.list[goal].deep < 11.2 && lands.list[start].deep >= 11.2) goal = start;
  const chain = [];
  for (let i = goal; i !== start; i = prev[i]) chain.unshift(i);
  let at = start;
  chain.forEach((next, i) => {
    cross(C, gaps[at][next].to, gaps[at][next].from);
    if (i === 0 || i === chain.length >> 1) C.lantern();
    at = next;
  });
  const top = lands.list[goal];
  const step = C.has('boulder') && !C.boulders.length, hill = C.addHill(top, K.R, C.faceHeight() * K.rise, step ? { crown: 0 } : {});
  if (hill < 0) throw new NoRoom('no room for a hill on the last islet');
  C.climb(hill, { parts: easy ? 1 : 2, lantern: true });
  crownOrStep(C, hill, K.crown + size * 1.5, { parts: 1 });
  C.summit();
  C.chest(C.spare());
  C.cache([C.farEnd(4), ...C.spare(6).slice(2)]);
}

/** The Islets plan (plans.js). */
export const ISLETS = { name: 'islets', lv: 2, can: ['vine', 'boulder'], more: { vine: ['boulder'], boulder: ['vine'] }, kinds: ['cluster'], biomes: ['temperate', 'rocky', 'tropical', 'cold'], fallback: 'climb', modules: MODULES,
  layout: coastPlan({ salt: 0x151e, kinds: ['cluster'], deep: 16 }, build) };
