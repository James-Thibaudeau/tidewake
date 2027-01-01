// What a whole frame on foot costs in every town you can walk (Phase 27, docs/feature-plan.md, "Room in the streets"):
// tidewake.debug.foot(). Each town is stood in at the same two spots, at midnight in clear weather, and one frame of it is
// counted: draws and triangles as the renderer really sent them, every pass of it, each one put down to the part of the
// picture it is for. So the parts add up to the frame, and `rest` (what they leave over) is 0 unless something here is wrong.
//
//   town            what NEAR_BUDGET (town-near.js) counts: streets, houses, the near kit, its people. `counted` is that sum on paper
//   trees           this island's own trees, their ink and shadows
//   you             the explorer, with whatever they wear and hold
//   ship            yours, at the pier
//   other islands   all of every other island in sight, its trees and towns too (`their trees` says how much of it those are)
//   everything else this island's ground, pier, rocks and bushes; the sea, the sky, and what the effects draw over the whole picture
//
// The same count comes out every time: a new voyage, the same hour, wind and clock, chance with a seed of its own, the islands built
// afresh round the pier, and the game holding still but for the steps taken here. Only `ms` differs from run to run (it is bench()'s).
// It counts the quality the page was loaded with: change the setting, reload and run it again for another.
import { PROPS } from './props.js';
import { WALKABLE } from './towns.js';
import { NAMES } from './eruption-text.js';
import { mulberry32 } from './util.js';
import { CAMP } from './camp-layout.js';
import { drawAt, middle, toSea, clearCards } from './debug-render.js';

/** Pixels: views()' own size, and on Low a phone's held upright (the size the design was measured at). */
const SIZE = { low: [1170, 1266], other: [2048, 1536] };
const SPOTS = ['board', 'pier'];
const PARTS = ['town', 'trees', 'you', 'ship', 'other islands', 'everything else'];
const TREES = new Set(['palm', 'roundTree', 'pine', 'snowPine', 'deadTree', 'birch', 'fruitTree', 'maple', 'goldMaple', 'bigTree']);
/** The far sea's, and what debug.far('dock', …) calls each. */
const PAST = { Rowanmouth: undefined, Warmwell: 'north', Lionhead: 'south' };
const POOL = 'far ones';
const SEED = 27, CLOCK = 100, MIDNIGHT = 0, WIND = [90, 1];
const LEAD = 12; // frames drawn before the one that is counted: with TAA the first after a jump leaves passes out, and the shadows find new things every 20

/** All thirteen, in the order they are gone to: the mountain wakes after the home towns, and the far sea is last. */
export const FOOT_TOWNS = [...[...WALKABLE].filter((n) => !(n in PAST)), NAMES.new, ...Object.keys(PAST)];

const none = () => ({ draws: 0, triangles: 0 });
const add = (to, draws, triangles) => { to.draws += draws; to.triangles += triangles; };

/** What rocks in the sea are, by their instances' places (a thing and its ink share those). What grows on an island says so itself (plants.js). */
function growing(g) {
  const names = new Map(Object.entries(PROPS).map(([name, geo]) => [geo, name])), out = new Map();
  for (const rec of g.streamer.built.values()) rec.group.traverse((o) => { if (o.isInstancedMesh && !o.userData.plants && names.has(o.geometry)) out.set(o.instanceMatrix, names.get(o.geometry)); });
  return out;
}
/** What share of a pool's draw is trees (plants.js: an island's far plants of every kind are one draw), or null for anything else. */
function treesIn(o, geometry) {
  const L = o.userData.plants;
  return L?.share ? L.share(geometry.drawRange.count, (type) => TREES.has(type)) : null;
}

/** Which part of the picture a thing drawn belongs to: (object) → [part, what it is]. */
function sorter(g) {
  const A = g.ashore, L = A.level, here = g.streamer.built.get(A.island)?.group, plants = growing(g), known = new Map();
  const near = L.near?.group, folk = A.town.people.art?.group, you = g.boat.explorer.root, ship = g.boat.group;
  const sort = (o) => {
    const plant = o.userData.plants ? o.userData.plants.type || POOL : plants.get(o.instanceMatrix);
    let town = false, name = '';
    for (let p = o; p; p = p.parent) {
      if (p === you) return ['you', 'explorer'];
      if (p === ship) return ['ship', 'ship'];
      if (p === near) return ['town', 'near kit'];
      if (p === folk) return ['town', 'people'];
      if (p === here) return town ? ['town', 'as from the sea'] : TREES.has(plant) || plant === POOL ? ['trees', plant] : ['everything else', `this island: ${plant || name || 'ground and pier'}`];
      if (p.name === 'island') return ['other islands', TREES.has(plant) || plant === POOL ? 'their trees' : 'the rest of them'];
      if (p.name === 'town' || p.name === 'camp') town = true;
      name = p.name || name;
    }
    return ['everything else', name || o.material?.name || o.material?.type || o.type];
  };
  return (o) => { let K = known.get(o); if (!K) known.set(o, K = sort(o)); return K; };
}

/** Which pass a draw is part of. */
const passOf = (g, camera, m) => (m.isMeshDepthMaterial || m.isMeshDistanceMaterial ? 'shadow maps' : camera === g.fx.seaPicture?.eye ? 'the sea mirrors' : m.name === 'motion' ? 'motion' : m.userData?.outline || m.userData?.width !== undefined ? 'ink' : 'the picture');

/** Draw one frame of the town you stand in and put every draw down to its part. `detail`: what each part is made of too. */
export function footFrame(g, api, { detail = false } = {}) {
  const R = g.renderer, info = R.info, auto = info.autoReset, was = Object.getOwnPropertyDescriptor(R, 'renderBufferDirect'), direct = R.renderBufferDirect, partOf = sorter(g);
  const parts = Object.fromEntries(PARTS.map((k) => [k, none()])), passes = {}, made = {}, theirs = none();
  // (everything three draws goes through this one call, shadow maps and whole-screen passes too)
  R.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
    const c = info.render.calls, t = info.render.triangles;
    direct.call(R, camera, scene, geometry, material, object, group);
    const draws = info.render.calls - c, all = info.render.triangles - t, [part, what] = partOf(object), wood = treesIn(object, geometry);
    add(passes[passOf(g, camera, material)] ||= none(), draws, all);
    // (a pool is one draw of trees, bushes and stones: the draw is the trees', if there are any in it, and the triangles go to whose they are)
    const put = (to, name, n, triangles) => { add(parts[to], n, triangles); add((made[to] ||= {})[name] ||= none(), n, triangles); if (name === 'their trees') add(theirs, n, triangles); };
    if (wood === null) { put(part, what, draws, all); return; }
    if (wood > 0) put(part, what, draws, all * wood);
    if (wood < 1) put(...(part === 'trees' ? ['everything else', 'this island: far ones'] : [part, 'the rest of them']), wood > 0 ? 0 : draws, all * (1 - wood));
  };
  info.autoReset = false;
  info.reset();
  try { api.draw(); } finally {
    info.autoReset = auto;
    if (was) Object.defineProperty(R, 'renderBufferDirect', was); else delete R.renderBufferDirect;
  }
  const frame = { draws: info.render.calls, triangles: Math.round(info.render.triangles) }, sum = Object.values(parts).reduce((s, P) => (add(s, P.draws, P.triangles), s), none());
  const near = g.ashore.level.near?.cost, folk = g.ashore.town.people.art?.cost;
  return {
    frame, parts, 'their trees': theirs, rest: { draws: frame.draws - sum.draws, triangles: Math.round(frame.triangles - sum.triangles) }, passes,
    counted: near ? { draws: near.calls + (folk?.calls || 0), triangles: Math.round(near.triangles + (folk?.triangles || 0)) } : null, ...(detail ? { made } : {}),
  };
}

/** Into `port`'s town by the port screen's own way, wherever you are. */
async function arrive(g, api, port, at) {
  if (port in PAST && g.dockedIsland?.name !== port) {
    if (g.ashore.active) await g.ashore.leave();
    api.far('dock', PAST[port]);
    api.step(0.1);
    clearCards(g);
  }
  const S = await api.town(port, at, port === NAMES.new ? CAMP.stages - 1 : undefined);
  if (typeof S === 'string') throw new Error(S);
}

/** Stand in `port` at `at`, everything as it is on every run. Resolves to what lets the game go again. */
async function stand(g, api, port, at) {
  // once to dock and see to its cards; then the islands are built afresh round the pier, or those left over from the last port would be in the picture
  await arrive(g, api, port, 'pier');
  await g.ashore.leave();
  clearCards(g);
  g.streamer.clear();
  g.streamer.buildAll(g.boat.pos.x, g.boat.pos.z);
  const run = g.update, own = Object.hasOwn(g, 'update'), chance = Math.random;
  const go = () => { if (own) g.update = run; else delete g.update; };
  const hold = () => { g.update = () => {}; };
  hold(); // (in a page that is showing, its own frames would go by between the steps)
  Math.random = mulberry32(SEED);
  g.elapsed = CLOCK; g.state.day = 1;
  Object.assign(g.boat.explorer, { glanceTarget: 0, glanceTimer: LEAD }); // (no looking about: it isn't over before the frame is drawn)
  api.weather('clear'); api.wind(...WIND); api.time(MIDNIGHT);
  const step = (s) => { go(); try { api.step(s); } finally { hold(); } };
  const free = () => { go(); Math.random = chance; api.wind('free'); };
  try {
    step(0.5); // (the sky follows the hour as the game goes on: a town laid before it has is peopled as by day)
    if (g.env.night < 0.99) throw new Error('it is not night');
    await arrive(g, api, port, at);
    clearCards(g);
    api.time(MIDNIGHT);
    const t = g.elapsed;
    step(1);
    if (g.elapsed === t) throw new Error('the game is standing still: something is open over it');
  } catch (e) { free(); throw e; }
  return { step, free };
}

/**
 * Every walked town's frame on foot, by part: { size, quality, towns: { name: { board: { ms, frame, parts, 'their trees', rest, passes, counted }, pier: … } } }.
 * opts: { only: [names], spots: ['board', 'pier' or anything town(port, at) takes], size: [w, h], frames (timed; 0: count only), detail: true (what each
 * part is made of: `made`) }. Starts a test voyage: finish with restoreSave(). Async, about 20 s
 * (5 with frames: 0).
 */
export async function foot(g, api, { only = FOOT_TOWNS, spots = SPOTS, size = g.settings.quality === 'low' ? SIZE.low : SIZE.other, frames = 40, detail = false } = {}) {
  const odd = only.filter((n) => !FOOT_TOWNS.includes(n));
  if (odd.length) return `foot({ only: ${JSON.stringify(odd)} }): choose from ${FOOT_TOWNS.join(' | ')}.`;
  if (g.mode !== 'title') await toSea(g);
  api.start();
  api.give({ upgrades: 'max' });
  const out = {}, at = drawAt(g, size), back = g.fx.atWhole(), ui = g.ui, dark = Object.getOwnPropertyDescriptor(ui, 'fade');
  ui.fade = async () => {}; // (going ashore and back waits for the picture to darken, in real time: most of a minute in all)
  try {
    for (const port of FOOT_TOWNS.filter((n) => only.includes(n))) {
      out[port] = {};
      for (const spot of spots) {
        let S = null;
        try {
          S = await stand(g, api, port, spot);
          at.on(); // (after arriving: a level has a camera of its own)
          for (let i = 0; i < LEAD; i++) { S.step(1 / 60); api.draw(); }
          if (g.fx.csm) g.fx.scan(g.view.scene);
          S.step(1 / 60);
          const F = footFrame(g, api, { detail });
          out[port][spot] = { ms: frames ? Math.round(middle([0, 1, 2].map(() => api.bench(frames).ms)) * 100) / 100 : null, ...F };
        } catch (e) { out[port][spot] = { error: e.message }; } finally { at.off(); S?.free(); }
      }
    }
  } finally {
    back();
    try { await toSea(g); } finally { if (dark) Object.defineProperty(ui, 'fade', dark); else delete ui.fade; }
  }
  return { size: size.join('×'), quality: g.settings.quality, effects: g.fx.enabled !== false, towns: out };
}
