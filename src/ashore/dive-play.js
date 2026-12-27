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
//
// Its sound (23.4; audio/dive.js): `setDive` says each frame how the dive stands, which
// muffles the world and keeps the helmet's bubbles going; the moments are played by name
// (over the side, a bell, the dial full, running low, out of air and the haul, the hose
// taut, set back). `musicMoment()` hands the director how deep you are, for the `under` cue.
//
// What lives there (23.5; the rules are dive-creatures.js, the art dive-life-art.js): `life`
// is the site's creatures, stepped after the controller. Walking close to one of the eight is
// a sighting (the `sighting` event: the log's card, and a banner here); a jellyfish's bump and
// the moray's snap are a sound and, the first time on a dive, a line. One of the living sea's
// that was near the ship as you went over passes overhead (overheadFor).
//
// The two sites made by hand (23.7) say what they are at the foot of the anchor line (PLACES);
// at the lip of the Deep the edge has a line, and what looks up another.
import { DIVE } from '../config.js';
import { DiveAir, dial } from './dive-air.js';
import { diveGear } from '../explorer-dive.js';
import { DOWN, LIFE, COURT, LIP } from '../dive-text.js';
import { diveLevel } from '../music-cues.js';
import { DiveLife } from './dive-creatures.js';
import { overheadFor } from './dive-life.js';
import { SIGHTINGS } from '../story-text.js';

const PLACES = { court: COURT.banner, deep: LIP.banner };
const EDGE = 4;       // m from the lip of the Deep's edge at which its line is said

export class Diving {
  constructor(ashore) {
    this.ashore = ashore;
    this.air = null;      // the dial, the bells and the hose (DiveAir), while under water
    this.gear = null;     // what the diver wears (diveGear)
    this.haul = null;     // { t, v } while the hose hauls you up
    this.life = null;     // what lives at the site (DiveLife), while under water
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
    this.life = new DiveLife(level, DIVE);
    // (a whale, dolphins or turtles near the ship as you go over: they pass overhead while you are down)
    const sea = g.seaEvents?.live, b = g.boat.pos;
    this.overhead = overheadFor(sea?.actor?.pos ? { kind: sea.kind, x: sea.actor.pos.x, z: sea.actor.pos.z } : null, b);
    this.told = {};
    this.place = PLACES[level.kind] || null;
    level.moor?.(g.boat); // (your own hull overhead: dive.js)
    this.haul = null; this.inBell = false; this.wasLow = false; this.taut = false; this.shown = -1; this.toldBell = false; this.deep = 0; this.hoseAt = -9;
    g.ui.setAir(1, false);
    document.body.classList.add('diving');
    // (what to do down there, on your first dive)
    const said = g.state.dive.told;
    if (!said.tip) { said.tip = true; g.ui.toast(DOWN.tip, 'info'); }
    g.audio.setDive({ depth: level.depth || 0, low: false, out: false, bell: false });
    g.audio.play('dive-in');
  }

  /** Off with the gear (as you leave, before the explorer goes back aboard). */
  leave() {
    if (!this.air) return;
    this.gear?.dispose();
    this.air = null; this.gear = null; this.haul = null; this.life = null;
    this.ashore.game.ui.setAir(null);
    this.ashore.game.audio.setDive(null);
    document.body.classList.remove('diving', 'diveLow');
  }

  /** Before the controller: the dial, an air bell, sinking slowly while jump is held. */
  update(dt, ctl, input) {
    if (!this.air || this.haul) return;
    const g = this.ashore.game, ev = this.air.update(dt, ctl, input);
    if (ev.bell && !this.inBell) {
      g.audio.play('dive-bell');
      if (!this.toldBell) { this.toldBell = true; g.ui.toast(DOWN.bell, 'info'); }
    }
    this.inBell = !!ev.bell;
    this.look(ev.bell);
    this.ashore.cam.pushing = Math.hypot(input.wishX || 0, input.wishZ || 0) > 0.05;   // (it doesn't turn while you steer by it)
    if (ev.filled) g.audio.play('dive-filled');
    if (ev.low && !this.wasLow && !ev.out) { g.ui.toast(DOWN.low, 'info'); g.audio.play('dive-low'); }
    this.wasLow = ev.low;
    if (ev.out) {
      // the bubbles stop, the edges dim, and the hose takes you up
      this.haul = { t: 0, v: 0, gone: false };
      this.look(null);
      g.ui.toast(DOWN.out, 'info');
      g.audio.play('dive-out');
      g.audio.play('dive-haul', { delay: 0.1, dur: 1.5 });
    }
  }

  /** Air bell `b` that you are in, or null: its shell is taken away and the camera finds a view into it (camera.js, `pocket`). */
  look(b) {
    const A = this.ashore;
    if (A.cam.pocket === b) return;
    A.cam.pocket = b;
    A.level.openBell?.(b?.id ?? null);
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
    if (this.place && !this.told.place) { this.told.place = true; g.ui.banner(...this.place); }
    if (A.level.lipAt && !this.told.edge && ctl.grounded && A.level.lipAt(ctl.pos.x) - ctl.pos.z < EDGE) { this.told.edge = true; g.ui.toast(LIP.edge, 'info'); }
    this.creatures(dt, ctl);
    if (!this.haul) {
      const ev = air.tether(ctl);
      // (the hose's creak as it goes taut, and not again while you lean on it)
      if (ev.taut && !this.taut && t - this.hoseAt > 1.5) { this.hoseAt = t; g.audio.play('dive-hose'); }
      this.taut = ev.taut;
      if (ev.tell) g.ui.toast(DOWN.hose, 'info');
      if (ev.setBack) {
        // down a crack too deep for the hose: a blink, and back at the last bell (or the line)
        A.cam.snap(ctl, ctl.yaw);
        A.lastGroundY = ctl.pos.y;
        A.hazards?.reset();
        g.ui.fade(1, 0).then(() => g.ui.fade(0, 0.5));
        g.audio.play('dive-back');
        g.ui.toast(air.last ? DOWN.setBack : DOWN.setBackLine, 'info');
      }
    }
    const d = dial(air.air, air.max), k = Math.round(d.k * 200) / 200;
    if (k !== this.shown) { this.shown = k; g.ui.setAir(d.k, d.low); }
    document.body.classList.toggle('diveLow', d.low || !!this.haul);
    g.audio.setDive({ depth: -ctl.pos.y, low: d.low, out: air.out || !!this.haul, bell: this.inBell });
    const at = ctl.drawn();
    this.gear?.update(at, { line: A.level.line, top: A.level.hoseTop, hand: A.hand, reach: air.hose.reach, taut: this.taut, out: air.out, depth: A.level.depth }, t, dt);
  }

  /** What lives there, after the controller: a card for what you walk close to, a jellyfish's bump, the moray. */
  creatures(dt, ctl) {
    const L = this.life, g = this.ashore.game;
    if (!L) return;
    const was = L.over?.kind || null;
    const ev = L.update(dt, this.haul ? null : ctl, { quiet: !!ctl.ladder, overhead: this.overhead });
    for (const kind of ev.seen) {
      const b = g.boat.pos, T = SIGHTINGS[kind];
      g.events.emit('sighting', { kind, x: b.x, z: b.z, day: g.state.day || 1 });
      const n = g.state.sightings?.seen?.[kind]?.n || 1;
      g.ui.banner(T.name, n === 1 ? SIGHTINGS.first : SIGHTINGS.again.replace('{n}', n));
      g.audio.play('dive-sight');
      if (kind === 'eye' && this.ashore.level.lipAt) g.ui.toast(LIP.eye, 'info');
    }
    const tell = (key) => { if (!this.told[key]) { this.told[key] = true; g.ui.toast(LIFE[key], 'info'); } };
    if (ev.bumped) { g.audio.play('dive-sting'); tell('jelly'); }
    if (ev.reared) { g.audio.play('dive-rear'); tell('moray'); }
    if (ev.snapped || ev.missed) g.audio.play('dive-snap', { volume: ev.snapped ? 1 : 0.6 });
    if (L.over && !was) g.ui.toast(LIFE.overhead[L.over.kind], 'info');
  }

  /** For the score (ashore.js, musicPlace): how deep you are while under water, and the level the cue had a moment ago; or null. */
  musicMoment() {
    const p = this.ashore.ctl?.pos;
    if (!this.air || !p) return null;
    const depth = Math.max(0, -p.y);
    this.deep = diveLevel(depth, this.deep);
    return { depth, was: this.deep };
  }

  /** How the dive stands, for debug.dive(). */
  state() {
    const air = this.air;
    if (!air) return null;
    const L = this.life;
    return { air: Math.round(air.air * 10) / 10, of: air.max, tier: air.tier, reach: air.hose.reach, depth: air.hose.depth, bell: air.last?.id || null, taut: this.taut, out: air.out, hauling: !!this.haul,
      life: L ? { cards: L.cards.map((c) => `${c.kind}${c.seen ? ' (seen)' : ''}`), jellies: L.jellies.length, morays: L.morays.map((m) => m.state), overhead: this.overhead } : null };
  }
}
