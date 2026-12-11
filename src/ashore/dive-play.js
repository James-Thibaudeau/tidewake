// The game's side of a dive (Phase 23.2; the rules are dive-air.js): a level
// with `dive` is walked under water. `enter()` as the level is built puts the
// gear on (explorer-dive.js's diveGear: the helmet, the hose, the breath's
// bubbles), moors your ship over the anchor (the level's) and fills the dial; `update()` each frame before the controller
// runs the dial down (or fills it in a bell) and lets holding jump sink you
// slowly; `tether()` after it keeps you on the hose (taut at its reach, set
// back at the last bell from a crack too deep for it) and moves the dial and
// the gear; `hauling()` stands in for the controller while the hose hauls you
// up, out of air; `leave()` takes the gear off. Out of air costs nothing but
// the walk: you come up at the helm with every coin you picked up (they went
// into the hold as you found them, as ashore).
import { DIVE } from '../config.js';
import { DiveAir, dial } from './dive-air.js';
import { diveGear } from '../explorer-dive.js';
import { DIVE_TEXT } from '../dive-text.js';

export class Diving {
  constructor(ashore) {
    this.ashore = ashore;
    this.air = null;      // the dial, the bells and the hose (DiveAir), while under water
    this.gear = null;     // what the diver wears (diveGear)
    this.haul = null;     // { t, v } while the hose hauls you up
  }

  get active() { return !!this.air; }

  /** What the explorer's pose is told (explorer-dive.js): in a bell, or hauled up. Null when not under water. */
  get pose() { return this.air ? { bell: !!this.inBell, haul: !!this.haul } : null; }

  /** Under water on `level` (if it is a dive), with the gear of tier `I.gear` (or the site's own). */
  enter(level, I) {
    this.leave();
    if (!level.dive) return;
    const A = this.ashore, g = A.game;
    this.air = new DiveAir(level, DIVE, I?.gear || level.tier);
    this.gear = diveGear(g.boat.explorer, A.scene, this.air.tier);
    level.moor?.(g.boat); // (your own hull overhead: dive.js)
    this.haul = null; this.inBell = false; this.wasLow = false; this.taut = false; this.shown = -1; this.toldBell = false;
    g.ui.setAir(1, false);
    document.body.classList.add('diving');
    g.ui.toast(DIVE_TEXT.first, 'info');
  }

  /** Off with the gear (as you leave, before the explorer goes back aboard). */
  leave() {
    if (!this.air) return;
    this.gear?.dispose();
    this.air = null; this.gear = null; this.haul = null;
    this.ashore.game.ui.setAir(null);
    document.body.classList.remove('diving', 'diveLow');
  }

  /** Before the controller: the dial, an air bell, sinking slowly while jump is held. */
  update(dt, ctl, input) {
    if (!this.air || this.haul) return;
    const g = this.ashore.game, ev = this.air.update(dt, ctl, input);
    if (ev.bell && !this.inBell) {
      g.audio.play('click');
      if (!this.toldBell) { this.toldBell = true; g.ui.toast(DIVE_TEXT.bell, 'info'); }
    }
    this.inBell = !!ev.bell;
    if (ev.filled) g.audio.play('chime', { n: 5 });
    if (ev.low && !this.wasLow && !ev.out) g.ui.toast(DIVE_TEXT.low, 'info');
    this.wasLow = ev.low;
    if (ev.out) {
      // the bubbles stop, the edges dim, and the hose takes you up
      this.haul = { t: 0, v: 0, gone: false };
      g.ui.toast(DIVE_TEXT.out, 'info');
      g.audio.play('slam', { volume: 0.3 });
    }
  }

  /** While the hose hauls you up: the controller rests and you rise, faster and faster, then the fade and the helm. */
  hauling(dt, ctl) {
    const H = this.haul;
    if (!H || !ctl) return false;
    H.t += dt; H.v = Math.min(7, H.v + dt * 8);
    const p = ctl.pos;
    ctl.prev.x = p.x; ctl.prev.z = p.z; ctl.prev.y = p.y = Math.min(-0.5, p.y + H.v * dt);
    ctl.vel.x = ctl.vel.z = 0; ctl.vel.y = H.v;
    ctl.grounded = false; ctl.groundOn = null; ctl.jump = null;
    this.ashore.lastGroundY = p.y;
    if (H.t > 1.6 && !H.gone) { H.gone = true; this.ashore.leave(); }
    return true;
  }

  /** After the controller: the hose, the dial on the screen, and the gear drawn where you are. */
  tether(dt, t, ctl) {
    if (!this.air) return;
    const A = this.ashore, g = A.game, air = this.air;
    if (!this.haul) {
      const ev = air.tether(ctl);
      this.taut = ev.taut;
      if (ev.tell) g.ui.toast(DIVE_TEXT.hose, 'info');
      if (ev.setBack) {
        // down a crack too deep for the hose: a blink, and back at the last bell (or the line)
        A.cam.snap(ctl, ctl.yaw);
        A.lastGroundY = ctl.pos.y;
        A.hazards?.reset();
        g.ui.fade(1, 0).then(() => g.ui.fade(0, 0.5));
        g.ui.toast(air.last ? DIVE_TEXT.setBack : DIVE_TEXT.setBackLine, 'info');
      }
    }
    const d = dial(air.air, air.max), k = Math.round(d.k * 200) / 200;
    if (k !== this.shown) { this.shown = k; g.ui.setAir(d.k, d.low); }
    document.body.classList.toggle('diveLow', d.low || !!this.haul);
    const at = ctl.drawn();
    this.gear?.update(at, { line: A.level.line, top: A.level.hoseTop, hand: A.hand, reach: air.hose.reach, taut: this.taut, out: air.out, depth: A.level.depth }, t, dt);
  }

  /** How the dive stands, for debug.dive(). */
  state() {
    const air = this.air;
    if (!air) return null;
    return { air: Math.round(air.air * 10) / 10, of: air.max, tier: air.tier, reach: air.hose.reach, depth: air.hose.depth, bell: air.last?.id || null, taut: this.taut, out: air.out, hauling: !!this.haul };
  }
}
