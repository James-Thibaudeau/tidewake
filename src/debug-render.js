// Console helpers for what a frame costs (docs/rendering-plan.md, 25.1): tidewake.debug.passes() and
// tidewake.debug.views(). bench() (debug.js) times the view you are in; passes() says what each part of it
// costs, and views() does both for ten fixed views, the same ones every time, so a change to the renderer
// can be held to its budget.
//
// A part's cost is the frame with it less the frame without it, turn and turn about. The browser has timers
// for the graphics card (EXT_disjoint_timer_query_webgl2) and they were tried first: on a Mac its stretches
// overlap, so a pass that does next to nothing read 4 ms and the parts came to several times the frame.
//
// views() draws at a size of its own (2048×1536 unless told), so the window's size doesn't matter. It starts
// a test voyage of its own each time: start() has backed the real save up, so finish with restoreSave().
import { surfaceUniforms } from './render/toon-light.js';
import { setMirror } from './render/sea-mirror.js';
const SIZE = [2048, 1536];
const round = (n, p = 2) => Math.round(n * 10 ** p) / 10 ** p;
const NOON = 0.42, SUNSET = 0.735, NIGHT = 0; // (hours as time() takes them)

/** Off an island and facing it, at an hour and in a weather. The camera is put behind the boat: left alone it comes round so slowly that a view would hang on the one before it. */
const atSea = (where, off, t, weather) => async (api, g) => {
  api.weather(weather); api.time(t); api.teleport(where, off);
  Object.assign(g.cam, { yaw: g.boat.heading, pitch: 0.3, dist: 30, lastLook: -10 });
  api.step(4); api.weather(weather); api.time(t);
};
/** On foot somewhere, by the debug helper that goes there. */
const onFoot = (go, t) => async (api) => { api.weather('clear'); api.time(t); await go(api); api.step(1); api.time(t); };

// The ten: what each is for is its name. The order goes from the sea to the shore, so nothing is sailed to twice.
const VIEWS = {
  'port, day': atSea('Port Haven', 120, NOON, 'clear'),
  'port, night': atSea('Lanternfall', 120, NIGHT, 'clear'),
  'mountain, day': atSea('Frostspire', 120, NOON, 'clear'),
  'mountain, storm': atSea('Frostspire', 120, NOON, 'storm'),
  'open sea, sunset': atSea('Frostspire', 900, SUNSET, 'breezy'),
  'grove on foot, day': onFoot((api) => api.ashore('The Elder Grove'), NOON),
  'temple on foot, night': onFoot((api) => api.ashore('Sunken Temple Isle'), NIGHT),
  'ridge walk, day': onFoot((api) => api.ridge('nest'), NOON),
  'under water': onFoot((api) => api.dive('reef'), NOON),
  'town on foot, day': onFoot((api) => api.town('Port Haven', 'board'), NOON),
};
export const VIEW_NAMES = Object.keys(VIEWS);
// One more, for ?measure (measure.js) and for whoever asks by name: it isn't one of the ten, so that their tables can still be compared.
VIEWS['town on foot, night'] = onFoot((api) => api.town('Port Haven', 'board'), NIGHT);

/** Hide every material in the scene that `pick` wants; returns what shows them again. */
function hide(scene, pick) {
  const mats = new Set();
  scene.traverse((o) => { const m = o.material; if (m && !Array.isArray(m) && m.visible && pick(m)) mats.add(m); });
  for (const m of mats) m.visible = false;
  return () => { for (const m of mats) m.visible = true; };
}

/** The parts of a frame that can be left out, by name: each leaves itself out and returns what puts it back. */
function partsOf(g) {
  const fx = g.fx, R = g.renderer, scene = g.view.scene, out = {};
  if (fx.csm && fx.enabled) out['shadow maps'] = () => { R.shadowMap.autoUpdate = false; return () => { R.shadowMap.autoUpdate = true; }; };
  out['ink hulls'] = () => hide(scene, (m) => m.userData.outline);
  out['see-through'] = () => hide(scene, (m) => m.transparent);
  if (g.ocean.mesh.visible && g.ocean.mesh.parent === scene) out.sea = () => { g.ocean.mesh.visible = false; return () => { g.ocean.mesh.visible = true; }; };
  if (out.sea && fx.flags.mirror && fx.enabled) {
    // (what the sea mirrors: all of it, and what stands over the water alone, each with the picture it needs)
    const P = fx.seaPicture, blind = () => { if (P) P.off = true; return () => { if (P) P.off = false; }; };
    out['sea mirrors'] = () => { const back = blind(); setMirror(false); return () => { back(); setMirror(true); }; };
    if (P) out['…what stands over it'] = blind;
  }
  if (fx.flags.surfaces && fx.enabled) out.surfaces = () => { surfaceUniforms.uSurfOn.value = 0; return () => { surfaceUniforms.uSurfOn.value = 1; }; };
  if (fx.skyLight && fx.enabled) out['sky light'] = () => { fx.skyLight.off = true; return () => { fx.skyLight.off = false; }; };
  if (fx.pipeline && fx.enabled) Object.assign(out, fx.pipeline.parts());
  return out;
}

export const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];

/**
 * What each part of the view you are in costs, in ms a frame: the frame with it less the frame without it
 * (the middle of `rounds` goes, each way in turn, `frames` frames at a time). The parts needn't add up to the frame: what nothing hides is drawn
 * instead of what is left out, and the solid things aren't listed. Differences under about 0.1 are noise.
 */
export function passes(g, api, { frames = 10, rounds = 5 } = {}) {
  if (g.fx.csm) g.fx.scan(g.view.scene);
  const back = g.fx.atWhole(); // (or each bench would make its pictures anew)
  const parts = partsOf(g), canvas = g.renderer.domElement, size = [canvas.width, canvas.height], out = {}, all = [];
  for (const [name, leaveOut] of Object.entries(parts)) {
    const diffs = [];
    for (let k = 0; k < rounds; k++) {
      const whole = api.bench(frames).ms, putBack = leaveOut();
      try { diffs.push(whole - api.bench(frames).ms); } finally { putBack(); }
      all.push(whole);
    }
    out[name] = round(middle(diffs));
  }
  back();
  return { ms: round(middle(all)), parts: out, size: size.join('×') };
}

/** Draw at `size` pixels whatever the window is; `off` puts back the size there was. */
export function drawAt(g, [w, h]) {
  const R = g.renderer, ratio = R.getPixelRatio(), c = R.domElement, was = [c.width / ratio, c.height / ratio];
  const set = (r, W, H) => {
    R.setPixelRatio(r); R.setSize(W, H, false); g.fx.setSize(W, H); // (the canvas keeps its size on the page)
    for (const cam of new Set([g.camera, g.view.camera])) { cam.aspect = W / H; cam.updateProjectionMatrix(); }
  };
  return { on: () => set(1, w, h), off: () => set(ratio, ...was) };
}

/** Close whatever card or page is open: the game stands still under one, and a view would be drawn as the last one left it. */
export function clearCards(g) {
  const ui = g.ui;
  if (ui.isStoryOpen) ui.storyStep(Infinity);
  if (ui.isFoundOpen) ui.closeFound('later');
  if (ui.isNameOpen) ui.closeNameCard(null);
  if (ui.isJournalOpen) ui.closeJournal();
  if (ui.isMapOpen) ui.closeMap();
}

/** Back to the helm from wherever the last view left you. */
export async function toSea(g) {
  if (g.ashore.active) await g.ashore.leave();
  if (g.mode === 'docked') g.setSail();
  clearCards(g);
}

/** Go to one of the fixed views and stand there, nothing open over it. (A test voyage must have begun.) */
export async function goTo(g, api, name) {
  await toSea(g);
  await VIEWS[name](api, g);
  clearCards(g);
}

/**
 * Pretend that frames take `ms` (a number, or a function of the seconds gone and of the size drawn at) for `seconds`, drawing every nth (`every`), and say when and how the drawn size changed
 * (render/pace.js): the game goes on meanwhile, or stands still with `step: false`. `each(n, t)`: called after every frame drawn, for a test that looks at the pictures.
 */
export function pace(g, { ms = 30, seconds = 12, step = true, every = 1, each = null } = {}) {
  const fx = g.fx, log = [];
  if (!fx.pace) return `Only High follows the frame rate, and only without ?draw= (this is ${g.settings.quality}).`;
  let t = 0, n = 0, was = fx.flags.draw;
  for (; t < seconds; n++) {
    const dt = (typeof ms === 'function' ? ms(t, fx.flags.draw) : ms) / 1000;
    t += dt;
    fx.keepPace(dt, g.view);
    if (step) g.update(Math.min(dt, 0.05));
    if (n % every === 0) { fx.update(g, g.view); fx.render(g.view, Math.min(dt, 0.05)); each?.(n, t); }
    if (fx.flags.draw !== was) log.push({ at: round(t, 1), size: was = fx.flags.draw });
  }
  const S = fx.pipeline.scene;
  return { changes: log, size: fx.flags.draw, drawn: `${S.width}×${S.height}`, frames: n, wait: fx.pace.wait, taken: round(fx.pace.taken * 1000, 1) };
}

/**
 * The ten fixed views, each drawn and timed: { ms (bench: a frame in all, the middle of three runs), js (what
 * of it is the page's own work), parts (passes), calls, triangles }. opts: { only: [names], size: [w, h],
 * frames, parts: false (leaves those out: a few seconds a view less) }. Starts a test voyage; finish with
 * restoreSave(). Async; about a minute.
 */
export async function views(g, api, { only = VIEW_NAMES, size = SIZE, frames = 40, parts = true } = {}) {
  const odd = only.filter((n) => !VIEWS[n]);
  if (odd.length) return `views({ only: ${JSON.stringify(odd)} }): choose from ${Object.keys(VIEWS).join(' | ')}.`;
  if (g.mode !== 'title') await toSea(g);
  api.start();
  api.give({ upgrades: 'max' });
  const out = {}, at = drawAt(g, size), back = g.fx.atWhole();
  try {
    for (const name of only) {
      await toSea(g);
      try { await VIEWS[name](api, g); } catch (e) { out[name] = { error: e.message }; continue; }
      at.on(); // (after arriving: a level has a camera of its own)
      try {
        clearCards(g); // (arriving somewhere may have opened one)
        const was = g.elapsed;
        api.step(0.1);
        if (g.elapsed === was) { out[name] = { error: 'the game is standing still: something is open over it' }; continue; }
        const P = api.profile(), ms = middle([0, 1, 2].map(() => api.bench(frames).ms)), t0 = performance.now();
        for (let i = 0; i < frames; i++) api.draw();
        const js = (performance.now() - t0) / frames;
        out[name] = { ms: round(ms), js: round(js), ...(parts ? { parts: passes(g, api).parts } : {}), calls: P.calls, triangles: P.triangles };
      } finally { at.off(); }
    }
  } finally { back(); await toSea(g); }
  const C = g.settings;
  return { size: size.join('×'), quality: C.quality, effects: g.fx.enabled !== false, views: out };
}
