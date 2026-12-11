// The game's side of the pressed-flower book ashore (the rules are flowers.js,
// the look flower-art.js): `enter()` as a level is built, its flower stands
// where the level says (level.flower) unless it is already in your hat band or
// in the book; `prompt()` offers to pick it; `update()` each frame sways it and
// lights it after dark, and plays the picking: the explorer kneels, reaches,
// and comes up with it (the pose is explorer-pick.js). A picked flower is in
// state.home.flowers.picked at once, saved with the voyage, so neither a wreck
// nor a reload loses it; Grandma presses it the next time you dock at Port
// Haven (home.js). A far island's flower is kept under its far key (`far:<id>`).
import { flowerOf } from './flowers.js';
import { buildFlower } from './flower-art.js';
import { FLOWER_TEXT } from '../home-text.js';
import { normalizeHome } from '../home-news.js';
import { wrapAngle } from '../util.js';

const PICK = 1.7;      // seconds, kneeling down to standing up with it
const TAKE = 0.5;      // the moment in the pick (0-1) the bloom comes away in the hand
const NEAR = 1.25;     // this close, and on its level, you are offered it

const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));

export class Picking {
  constructor(ashore) {
    this.ashore = ashore;
    this.F = null;         // the level's flower { x, y, z, kind }, while it grows
    this.art = null;
    this.t = -1;           // how far into a pick (seconds), or -1
  }

  get game() { return this.ashore.game; }
  /** Picking now: the explorer stays put. */
  get busy() { return this.t >= 0; }
  /** For the explorer's pose (explorer-pick.js): { k } 0 → 1 through the pick, or null. */
  get pose() { return this.busy ? { k: Math.min(1, this.t / PICK) } : null; }

  /** The save's flower record. */
  get record() {
    const st = this.game.state;
    if (!st.home || !Array.isArray(st.home.told)) st.home = normalizeHome(st.home, st);
    return st.home.flowers;
  }

  /** A level has been built: its flower, if it has one and you haven't got it yet. */
  enter(level, I) {
    this.leave();
    // (kept by the island's record key: a far island's is `far:<id>`, ashore.js keyOf)
    const kind = level.flower?.kind || flowerOf(I), R = this.record, id = this.ashore.keyOf(I);
    if (!kind || !level.flower || R.picked[id] || R.pressed[id]) return;
    this.F = { ...level.flower, kind, id };
    this.art = buildFlower(kind);
    this.art.group.position.set(this.F.x, this.F.y + (this.F.lift || 0), this.F.z);   // (lift: a water lily floats on the water over the floor you wade on)
    this.art.group.rotation.y = (I.seed % 628) / 100;
    this.ashore.scene.add(this.art.group);
  }

  leave() {
    if (this.art) { this.art.group.removeFromParent(); this.art.dispose(); }
    this.art = null; this.F = null; this.t = -1;
  }

  /** The HUD's line for it ('' once it's picked, or where none grows). */
  get left() { return this.F && !this.busy ? FLOWER_TEXT.grows : ''; }

  /** The prompt by the flower, or null. */
  prompt(p) {
    const F = this.F;
    if (!F || this.busy || Math.hypot(F.x - p.x, F.z - p.z) > NEAR || Math.abs(F.y - p.y) > 1.2) return null;
    return { prompt: fill(FLOWER_TEXT.pick, { flower: FLOWER_TEXT.names[F.kind] }), action: () => this.pick() };
  }

  /** Kneel, and pick it. */
  pick() {
    const A = this.ashore, F = this.F, ctl = A.ctl;
    if (!F || this.busy || !ctl) return;
    this.t = 0;
    this.took = false;
    // stop, and turn to face it (update)
    this.face = Math.atan2(F.x - ctl.pos.x, F.z - ctl.pos.z);
    ctl.vel.x = 0; ctl.vel.z = 0;
  }

  /** Every frame ashore: the flower sways (and glows at night); a pick goes on. */
  update(dt, t, night) {
    const A = this.ashore, g = this.game, F = this.F;
    if (!F) return;
    this.art.update(t, night);
    if (!this.busy) return;
    this.t += dt;
    const k = this.t / PICK, ctl = A.ctl;
    if (ctl) ctl.yaw += wrapAngle(this.face - ctl.yaw) * (1 - Math.exp(-12 * dt));
    if (k >= TAKE && !this.took) {
      this.took = true;
      g.audio.play('pick');
      this.record.picked[F.id] = g.state.day || 1;
      g.saveVoyage();
    }
    this.art.pluck(k < TAKE ? 0 : Math.min(1, (k - TAKE) / 0.25));
    if (k < 1) return;
    // stood up with it
    const name = FLOWER_TEXT.names[F.kind];
    this.leave();
    g.ui.setAshore(A.nameOf(A.island), A.trip, A.remaining());
    g.ui.toast(fill(FLOWER_TEXT.picked, { flower: name.charAt(0).toUpperCase() + name.slice(1) }), 'info');
    g.events.emit('flower', { island: A.island, kind: F.kind });
  }
}
