// A gamepad, through the standard Gamepad API. input.js reads it once a frame
// (poll), and only while one is connected, so it costs nothing without one.
// On foot: left stick moves, right stick looks, A jumps, X acts, a trigger
// runs, B ducks on a boulder run. At sea: left stick steers, the D-pad raises and lowers the sail, A or
// X acts, RB sets off a firework and LB changes which. Anywhere: Start
// pauses, Back opens the chart, Y the journal, and the D-pad's left and right step through
// the journal's Sightings cards. Button numbers are the
// standard mapping's (most pads, as the browser reports them).
import { PAD } from './config.js';

// a button's action, by control scheme (as input.js's KEYMAPS)
const COMMON = { 9: 'pause', 8: 'map', 3: 'journal', 14: 'prev', 15: 'next' };
const BUTTONS = {
  sea: { ...COMMON, 0: 'action', 2: 'action', 12: 'sailUp', 13: 'sailDown', 5: 'firework', 4: 'fireworkNext' },
  land: { ...COMMON, 0: 'jump', 2: 'action' },
  menu: { ...COMMON },
};
const A = 0, B = 1, LT = 6, RT = 7;
// how far the view turns for a pixel of drag (game.js, ashore/camera.js): the right stick is fed in as a drag
const DRAG_X = 0.006, DRAG_Y = 0.004;

/** A stick's axes with a round dead zone, rescaled so it starts from 0 at its edge: [x, y], length 0..1. */
function stick(x = 0, y = 0) {
  const m = Math.hypot(x, y);
  if (m < PAD.deadZone) return [0, 0];
  const k = Math.min(1, (m - PAD.deadZone) / (1 - PAD.deadZone)) / m;
  return [x * k, y * k];
}

export class Pad {
  constructor() {
    this.count = 0;     // pads connected (poll only runs while there is one)
    this.x = 0;         // left stick: right
    this.y = 0;         // …and forward (up on the stick)
    this.jump = false;  // A held
    this.run = false;   // a trigger pulled
    this.duck = false;  // B held
    this.down = [];     // which buttons were down at the last poll (for presses)
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    window.addEventListener('gamepadconnected', () => { this.count++; document.body.classList.add('pad'); });
    window.addEventListener('gamepaddisconnected', () => {
      this.count = Math.max(0, this.count - 1);
      if (!this.count) { this.clear(); document.body.classList.remove('pad'); }
    });
  }

  clear() {
    this.x = this.y = 0;
    this.jump = this.run = this.duck = false;
  }

  /** Read the first connected pad into `input` (an Input): held state here, presses and look there. */
  poll(input, dt) {
    let gp = null;
    for (const p of navigator.getGamepads()) if (p && p.connected) { gp = p; break; }
    if (!gp) { this.clear(); return; }
    const ax = gp.axes, b = gp.buttons;
    [this.x, this.y] = stick(ax[0], ax[1]);
    this.y = -this.y;
    const [rx, ry] = stick(ax[2], ax[3]);
    if (rx || ry) {
      input.look.dx += rx * PAD.lookX * dt / DRAG_X;
      input.look.dy += ry * PAD.lookY * dt / DRAG_Y;
    }
    const held = (i) => !!b[i] && (b[i].pressed || b[i].value > 0.5);
    this.jump = held(A);
    this.duck = held(B);
    this.run = (b[LT]?.value || 0) > PAD.trigger || (b[RT]?.value || 0) > PAD.trigger;
    const map = BUTTONS[input.scheme] || COMMON;
    for (let i = 0; i < b.length; i++) {
      const on = held(i);
      if (on && !this.down[i] && map[i]) input.press(map[i]);
      this.down[i] = on;
    }
  }
}
