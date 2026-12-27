// The game's side of his last cairn (Phase 24.5; where it stands is far-cairn.js, its look far-cairn-art.js, the
// words FAR_TEXT.cairn in far-text.js): `enter()` as a level comes in, if it has one (level.hisCairn); `prompt()`
// beside it offers to lift the top stone; `update()` plays the lifting: the explorer turns to it with both hands on
// the stone, it comes up off the page, and the card with his page comes up. The stone goes back when the card
// closes, and the page is under it for as often as you want to read it. The first time, state.far.cairn is set
// and saved at once, and a line says whose the rest of the sea is; then those of his crew who are aboard
// each say their line about it (far-crew.js).
import { CAIRN, LIFTED, POLE, handsAt } from './far-cairn.js';
import { FAR_TEXT } from '../far-text.js';
import { wrapAngle, clamp, damp } from '../util.js';

const T = FAR_TEXT.cairn;
const LIFT = 0.9;      // seconds, hands on the stone to the stone held clear
const BACK = 0.6;      // seconds, setting it down again

export class CairnPlay {
  constructor(ashore) {
    this.ashore = ashore;
    this.C = null;         // the level's cairn: its layout and its art { ..., art }
    this.step = null;      // 'lift' | 'read' | 'back' while the stone is moved, or null
    this.k = 0;            // how far the stone is up, 0-1
  }

  get game() { return this.ashore.game; }
  /** The stone is off its place: the explorer stays put. */
  get busy() { return !!this.step; }
  /** For the explorer's pose (ctx.push, a boulder's, with the hands where the stone is: explorer-push.js), or null. */
  get pose() { return this.busy ? { b: { hands: handsAt(this.k) } } : null; }

  enter(level) { this.leave(); this.C = level.hisCairn || null; }

  leave() { this.C = null; this.step = null; this.k = 0; }

  /** The prompt beside it, or null. */
  prompt(p) {
    const C = this.C;
    if (!C || this.busy || Math.hypot(C.x - p.x, C.z - p.z) > CAIRN.r + CAIRN.near || Math.abs(C.y - p.y) > 1.2) return null;
    return { prompt: T.prompt, action: () => this.lift() };
  }

  lift() {
    const ctl = this.ashore.ctl;
    if (!this.C || this.busy || !ctl) return;
    this.step = 'lift';
    const C = this.C, a = Math.atan2(ctl.pos.x - C.x, ctl.pos.z - C.z), s = Math.sin(C.rot), c = Math.cos(C.rot);
    this.face = a + Math.PI;
    this.from = a - C.rot;    // which side of the stack you are on, as the stack stands
    // a step up to it, so the stone is in reach (not where the pole is in the way)
    this.spot = { x: C.x + Math.sin(a) * LIFTED.stand, z: C.z + Math.cos(a) * LIFTED.stand };
    const px = C.x + POLE.x * c + POLE.z * s, pz = C.z - POLE.x * s + POLE.z * c;
    if (Math.hypot(px - this.spot.x, pz - this.spot.z) < 0.55) this.spot = { x: ctl.pos.x, z: ctl.pos.z };
    ctl.vel.x = 0; ctl.vel.z = 0;
    this.game.audio.play('boulderRoll', { volume: 0.5 });
  }

  /** Every frame ashore. */
  update(dt) {
    if (!this.busy || !this.C) return;
    const ctl = this.ashore.ctl;
    if (ctl) {
      ctl.yaw += wrapAngle(this.face - ctl.yaw) * (1 - Math.exp(-12 * dt));
      ctl.pos.x = damp(ctl.pos.x, this.spot.x, 10, dt);
      ctl.pos.z = damp(ctl.pos.z, this.spot.z, 10, dt);
    }
    if (this.step === 'lift') this.k = clamp(this.k + dt / LIFT, 0, 1);
    else if (this.step === 'back') this.k = clamp(this.k - dt / BACK, 0, 1);
    this.C.art?.lift(this.k, this.from);
    if (this.step === 'lift' && this.k >= 1) { this.step = 'read'; this.read(); }
    else if (this.step === 'back' && this.k <= 0) { this.step = null; this.game.audio.play('boulderSeat'); }
  }

  /** His page; and the first time it is read, kept, and what it means for the rest of the sea. */
  async read() {
    const g = this.game, R = g.state.far, first = !R.cairn;
    if (first) {
      R.cairn = true;
      g.audio.play('discover');
      g.saveVoyage();
    }
    await g.ui.showFound({ eyebrow: T.eyebrow, title: T.title, page: { text: T.page, sign: T.sign }, main: T.main });
    if (this.step === 'read') this.step = 'back';
    if (first) g.ui.toast(T.after, 'gold');
    g.far?.crew.atCairn(() => !!this.C && g.mode === 'ashore'); // (his crew's word on it: far-crew.js)
  }
}
