// How fast the game runs on this device, for somebody with nothing but a browser (docs/rendering-plan.md, 25.10): open the game with
// `?measure` on its address, press Start, and wait. Each quality setting in turn is loaded, put before five fixed views
// (debug-render.js has them) and timed two ways, and at the end there is a table to copy or to take a picture of.
//
//   frames a second   as the game is played: how often the screen really got a new picture. It can't pass the screen's own rate
//   ms a frame        drawn back to back, then waited for: what a frame costs, so how much room is left under the screen's rate
//
// Off unless asked for, and it leaves no trace: nothing is saved while it runs (save.js, keepNothing), so a voyage and the settings stay as they
// were, and nothing is sent anywhere. What it has measured so far is kept in the tab between loads (sessionStorage), as a setting needs a
// fresh page. A setting that brings the page down is written off, not tried for ever.
import { TIERS } from './render/tiers.js';
import { PACE, steady } from './render/pace.js';
import { keepNothing } from './save.js';
import { goTo } from './debug-render.js';
import { isTouch } from './config.js';

const KEY = 'tidewake.measure';
const VIEWS = { 'open sea, sunset': 'Sea', 'port, night': 'Port', 'town on foot, day': 'Town', 'town on foot, night': 'Night', 'grove on foot, day': 'Grove' };
const SETTINGS = Object.keys(TIERS).filter((q) => q !== 'ultra' || !isTouch); // (no phone is meant for Ultra)
const asked = new URLSearchParams(location.search).get('measure');

/** Is this a measuring run? */
export const measuring = asked !== null;
/** …and which setting it is at (null: none yet, the first page). */
const measuredQuality = Object.hasOwn(TIERS, asked || '') ? asked : null;

const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; } };
const write = (r) => { try { sessionStorage.setItem(KEY, JSON.stringify(r)); } catch { /* ignore */ } };
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
const go = (q) => { const U = new URL(location.href); U.searchParams.set('measure', q); location.replace(U); };

let el = null, shown = null; // (the card, and the table in it)
/** The card over the game: a heading, a line of text, a table maybe, and buttons ([label, what it does]). */
function card(title, text, table = '', buttons = []) {
  if (!el) {
    el = document.body.appendChild(document.createElement('div'));
    el.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9999;box-sizing:border-box;width:min(620px,94vw);max-height:94vh;overflow:auto;touch-action:auto;padding:14px 16px;border-radius:12px;background:#12284a;color:#fff8e7;font:15px/1.4 system-ui,sans-serif;border:2px solid #f4d58d;user-select:text;-webkit-user-select:text';
  }
  el.replaceChildren();
  const add = (tag, value, css) => { const e = el.appendChild(document.createElement(tag)); e.textContent = value; e.style.cssText = css; return e; };
  add('div', title, 'font-weight:700;font-size:18px;margin-bottom:4px');
  add('div', text, '');
  if (table) shown = add('pre', table, 'margin:10px 0 0;font:min(11px,2.3vw)/1.45 ui-monospace,Menlo,monospace;white-space:pre-wrap;user-select:text;-webkit-user-select:text');
  for (const [label, press] of buttons) add('button', label, 'margin:12px 8px 0 0;padding:9px 18px;font:600 15px system-ui,sans-serif;border-radius:9px;border:0;background:#ffd54a;color:#0b1830').onclick = (e) => press(e.target);
  // small and out of the way while it is timed: a card over the picture is work too
  const small = !table && !buttons.length;
  Object.assign(el.style, small ? { top: 'auto', bottom: '10px', transform: 'translateX(-50%)', width: 'auto', padding: '6px 12px' } : { top: '50%', bottom: 'auto', transform: 'translate(-50%,-50%)', width: 'min(620px,94vw)', padding: '14px 16px' });
}

/** The time between frames for `seconds`, as the game's own loop runs. (A page nobody can see gets next to none: then it gives up.) */
function watch(seconds) {
  return new Promise((done) => {
    const times = [];
    const end = performance.now() + seconds * 4000;
    let last = 0, sum = 0;
    const tick = (now) => {
      if (last) { const dt = (now - last) / 1000; if (dt > 0 && dt < PACE.gap) { times.push(dt); sum += dt; } }
      last = now;
      if (sum < seconds && performance.now() < end) requestAnimationFrame(tick); else done(times.length ? times : [PACE.gap]);
    };
    requestAnimationFrame(tick);
  });
}

/** One setting, all its views: { view: { fps, ms, size } }. */
async function timeAll(g, quality) {
  const api = g.debug, out = {};
  g.startNew(null);
  g.ui.storyStep?.(Infinity);
  g.setPaused(false);
  g.setPaused = () => {}; // (a screen that dims a moment, or a stray key, would leave the pause sheet over the rest)
  api.give({ upgrades: 'max' });
  for (const [view, name] of Object.entries(VIEWS)) {
    card(`Measuring ${TIERS[quality].name}`, `${name}… keep the screen on.`);
    await goTo(g, api, view);
    const back = g.fx.atWhole();
    try {
      for (let i = 0; i < 4; i++) { api.draw(); await wait(0.1); }
      await wait(1.5); // (shaders are made, islands stream in, a fade clears)
      const mean = steady(await watch(4)), first = api.bench(4).ms;
      const ms = api.bench(Math.max(6, Math.min(80, Math.round(1200 / first)))).ms;
      out[name] = { fps: Math.round(1 / mean), ms: Math.round(ms * 10) / 10 };
      if (g.fx.pace && mean > PACE.goal * PACE.slow) {
        // High, and slow: let its size follow, and see what that comes to
        back();
        await watch(12);
        out[name].then = { fps: Math.round(1 / steady(await watch(3))), size: g.fx.flags.draw };
      }
    } finally { back(); }
  }
  return out;
}

/** What the device says it is. */
function device(g) {
  const gl = g.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
  return {
    graphics: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    screen: `${innerWidth}x${innerHeight} at ${Math.round(devicePixelRatio * 100) / 100}x`,
    floats: !!gl.getExtension('EXT_color_buffer_float'), agent: navigator.userAgent,
  };
}

/** The table, as text that survives being pasted anywhere, and narrow enough for a phone held upright (58 letters). */
export function report(R) {
  const names = Object.values(VIEWS), D = R.device || {}, lines = [`Tidewake, frames a second and (ms a frame)`, ''];
  lines.push(['Setting'.padEnd(8), ...names.map((n) => n.padEnd(9))].join(' ').trimEnd());
  for (const q of SETTINGS) {
    const S = R.done?.[q];
    if (!S) continue;
    lines.push([TIERS[q].name.padEnd(8), ...(S.failed ? [S.failed] : names.map((n) => (S.views[n] ? `${S.views[n].fps} (${S.views[n].ms})` : '-').padEnd(9)))].join(' ').trimEnd());
    const then = S.failed ? [] : names.filter((n) => S.views[n]?.then);
    if (then.length) lines.push([' smaller', ...names.map((n) => (S.views[n]?.then ? `${S.views[n].then.fps} at ${Math.round(S.views[n].then.size * 100)}%` : '').padEnd(9))].join(' ').trimEnd());
    if (S.canvas) lines.push(`  canvas ${S.canvas}${S.errors ? `, errors: ${S.errors}` : ''}`);
  }
  return [...lines, '', `Screen ${D.screen}`, `Graphics ${D.graphics}${D.floats ? '' : ' (no float pictures)'}`, D.agent].join('\n');
}

function copy(text, button) {
  const say = (ok) => { button.textContent = ok ? 'Copied' : 'Take a screenshot instead'; };
  const byHand = () => { // (a page that isn't https has no clipboard of its own)
    const range = document.createRange(), sel = getSelection();
    range.selectNodeContents(shown);
    sel.removeAllRanges(); sel.addRange(range);
    try { say(document.execCommand('copy')); } catch { say(false); }
  };
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => say(true), byHand); else byHand();
}

/** Called by main.js before the settings are read: this run's own go over the player's, and nothing is written. */
export const measureQuietly = () => keepNothing({ quality: measuredQuality || 'low', effects: true, sound: false, music: false });

/** Called by main.js once the game stands ready at its title. */
export async function measure(g) {
  const start = () => { write({ done: {} }); go(SETTINGS[0]); };
  const mins = Math.ceil((SETTINGS.length * 60) / 60);
  if (!measuredQuality) {
    card('How fast does it run here?', `Each quality setting is tried in turn: about ${mins} to ${mins * 2} minutes. The page reloads between them. Charge the device, turn Low Power Mode off, keep this page open and don't touch it. Your voyage and your settings are not changed, and nothing is sent anywhere.`, '', [['Start', start]]);
    return;
  }
  const R = read(), q = measuredQuality;
  R.done ||= {};
  if (R.trying === q && !R.done[q]) R.done[q] = { failed: 'the page gave up' }; // (it was here before, and never finished)
  if (!R.done[q]) {
    R.trying = q;
    R.device = device(g);
    write(R);
    const errors = [], note = (e) => errors.push(String(e.message || e.reason || 'error').slice(0, 80));
    addEventListener('error', note); addEventListener('unhandledrejection', note);
    try {
      const views = await timeAll(g, q), c = g.renderer.domElement, gl = g.renderer.getContext(), bad = gl.getError();
      if (bad) errors.push(`WebGL ${bad}`);
      R.done[q] = { views, canvas: `${c.width}x${c.height}`, errors: errors.slice(0, 2).join('; ') };
    } catch (e) { R.done[q] = { failed: `stopped: ${String(e.message).slice(0, 80)}` }; }
  }
  R.trying = null;
  write(R);
  const next = SETTINGS.find((s) => !R.done[s]);
  if (next) { go(next); return; }
  const text = report(R);
  card('Done. Thank you!', 'Press Copy and paste it into a message, or take a picture of this page.', text, [['Copy', (b) => copy(text, b)], ['Again', start], ['Play', () => { location.href = location.pathname; }]]);
}
