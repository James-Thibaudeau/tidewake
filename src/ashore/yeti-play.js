// The game's side of the Yeti's island (Phase 20.5; the rules are yeti-rules.js, the
// level and him yeti.js): `enter()` as a level with a fight is built, `update()` each
// frame after the level's own (it reads what the fight and he did this frame:
// F.ev and level.fight.cues), `leave()` on the way out. It plays what happens: the
// wail as you climb, the banner and the tip the first time you come up onto the
// plateau, the three mittens in the corner (only up there), a whoosh for every throw
// and a splat where it lands, the rope's whip and a word for each knot, the
// knock-out (his roar, the stars' sting, the fade and coming round by the lantern),
// and the freeing: the record (game.yeti.freed), the sting, the banner, the
// snowball on your head and his laugh, and his call from the rim with its answer.
// On a later landing he is already sitting on his rim (once a visit, a wave).
// The music's moment (`musicMoment`: { left } while he is angry and tangled) is
// handed to the director by ashore.js (musicPlace). Words: yeti-text.js.
import { clamp } from '../util.js';
import { plateauLocal } from './yeti-layout.js';
import { ARENA, FREED } from '../yeti-text.js';

const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (v[k] ?? m));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class YetiPlay {
  constructor(ashore) {
    this.ashore = ashore;
    this.fight = null;    // the level's fight (yeti.js level.fight), if it has one
    this.T = null;        // its plateau
    this.up = false;      // on the plateau now
    this.wailT = 2;       // seconds until he wails again while you climb
    this.kneeling = false;
    this.fadeT = -1;      // seconds until the knock-out's fade
    this.waved = false;   // the wave from the rim, once a visit
    this.mitts = null;    // the mittens the HUD shows (null: hidden)
    this._L = {};
  }

  get game() { return this.ashore.game; }
  get flags() { return this.game.state.story.flags; }

  /** A level is built: if it is the Yeti's, him as the save has him (tangled, or at home on his rim). */
  enter(L) {
    this.fight = L.fight || null;
    this.T = L.yeti || null;
    this.up = false; this.kneeling = false; this.fadeT = -1; this.waved = false; this.wailT = 2;
    if (!this.fight) return;
    const stage = this.game.state.yeti?.stage;
    if (stage === 'freed' || stage === 'told') this.fight.set({ freed: true, home: true });
    this.setMitts(null);
  }

  leave() {
    if (!this.fight) return;
    this.fight = null; this.T = null;
    this.setMitts(null);
  }

  /** The score's moment (music-cues.js `yeti`): knots still tied while he is angry and tangled, or null. */
  musicMoment() {
    const F = this.fight?.F;
    return F && (F.state === 'fight' || F.state === 'out') ? { left: F.left } : null;
  }

  setMitts(n) {
    if (n === this.mitts) return;
    this.mitts = n;
    this.game.ui.setMittens?.(n);
  }

  /** A sound from (x, z), quieter the further it is from you. */
  play(name, x, z, opts = {}, far = 40) {
    const p = this.ashore.ctl.pos, d = Math.hypot(x - p.x, z - p.z);
    this.game.audio.play(name, { ...opts, volume: (opts.volume ?? 1) * clamp(1.15 - d / far, 0.15, 1) });
  }

  // ---------------------------------------------------------------- update
  /** After the level's update this frame: what the fight and he did, said and played. */
  update(dt) {
    const F = this.fight?.F;
    if (!F) return;
    const g = this.game, ui = g.ui, ev = F.ev, T = this.T, p = this.ashore.ctl.pos, at = plateauLocal(T, p.x, p.z, this._L);
    const up = at.r < T.r + 0.6 && p.y > T.c.y - 1.5, came = up && !this.up;
    this.up = up;

    // ---- before you're up: he wails now and then, louder the nearer the plateau (and never once he's free)
    if (F.state === 'wait' && !up && (this.wailT -= dt) <= 0) {
      this.wailT = 7 + Math.random() * 4;
      const near = clamp(1 - (at.r - T.r) / 70, 0, 1);
      g.audio.play('yeti-wail', { near, volume: 0.45 + 0.55 * near });
    }
    // ---- coming up onto the plateau: the first time, who he is and what to do; on a later visit, his wave
    if (came && F.state !== 'freed' && !this.flags.yetiMet) {
      this.flags.yetiMet = true;
      g.audio.play('yeti-roar', { volume: 0.7 });
      ui.banner(ARENA.see.title, ARENA.see.sub);
      setTimeout(() => { if (this.fight) ui.toast(ARENA.tip, 'info'); }, 2600);
    }
    if (came && F.state === 'freed' && !this.fight.busy && !this.waved) {
      this.waved = true;
      ui.toast(FREED.again, 'info');
    }
    // the mittens, only up there while he is tangled
    this.setMitts(F.state !== 'freed' && (up || F.state === 'fight' || F.state === 'out') ? F.mittens : null);

    // ---- the fight
    if (ev.threw) this.play('snow-whoosh', T.c.x, T.c.z, { volume: 0.8 });
    if (ev.rolled) {
      const r = ev.rolled, d = Math.hypot(p.x - r.x, p.z - r.z);
      this.play('snow-roll', r.x, r.z, { dur: clamp(d / r.speed + 0.8, 1, 3.5) });
      if (!this.flags.yetiRoller) { this.flags.yetiRoller = true; ui.toast(ARENA.roller, 'warn'); }
    }
    for (const b of ev.splashes) {
      const mine = ev.hit && Math.hypot(b.x - ev.hit.x, b.z - ev.hit.z) < 0.01;
      if (!mine) this.play('snow-splat', b.x, b.z, { volume: 0.7 });
    }
    if (ev.hit) {
      g.audio.play('snow-splat', { hit: true });
      ui.toast(ARENA.hit, 'warn');
      if (g.ui.touch) try { navigator.vibrate?.(50); } catch { /* no buzz here */ }
      // the first time a snowball stops you at a knot: how to do it
      if (this.kneeling && !this.flags.yetiKneel) { this.flags.yetiKneel = true; setTimeout(() => ui.toast(ARENA.kneel, 'info'), 1400); }
    }
    if (ev.untied >= 0 && !ev.freed) {
      const k = F.knots[ev.untied].k;
      this.play('rope-whip', k.x, k.z);
      ui.toast(F.left === 1 ? ARENA.last : fill(ARENA.knot, { n: F.left }), 'gold');
    }
    // knocked out: he roars, the stars go round, the screen fades, and you come round by the lantern
    if (ev.out) {
      this.play('yeti-roar', T.c.x, T.c.z);
      g.audio.musicPhrase?.('yeti-out');
      this.fadeT = F.Y.out - 0.6;
    }
    if (this.fadeT >= 0 && (this.fadeT -= dt) < 0) ui.fade(1, 0.5);
    if (ev.back) {
      this.fadeT = -1;
      ui.fade(0, 0.5);
      ui.toast(ARENA.out, 'info');
    }
    this.kneeling = F.kneel != null;

    // ---- free
    if (ev.freed) this.freed(ev.freed, ev.untied);
    for (const c of this.fight.cues) this.cue(c);
  }

  /** The last knot: kept on the save, the sting and the banner; the scene is yeti.js's. */
  freed({ hits }, last) {
    const g = this.game, k = this.fight.F.knots[last]?.k;
    if (k) this.play('rope-whip', k.x, k.z);
    this.heard = g.state.yeti?.stage === 'heard';
    g.yeti?.freed(this.ashore.island, hits);
    this.setMitts(null);
    g.audio.musicPhrase?.('yeti-freed');
    g.ui.banner(FREED.banner.title, FREED.banner.sub);
  }

  /** What he did once he's free (yeti.js level.fight.cues). */
  async cue(c) {
    const g = this.game, T = this.T;
    if (c === 'throw' || c === 'toss') this.play('snow-whoosh', T.c.x, T.c.z, { volume: c === 'toss' ? 0.5 : 0.7 });
    else if (c === 'bonk') { g.audio.play('snow-splat', { hit: true, volume: 0.6 }); g.ui.toast(FREED.plop, 'info'); }
    else if (c === 'huff') this.play('yeti-huff', T.c.x, T.c.z);
    else if (c === 'call') {
      g.audio.play('yeti-call');
      await sleep(2300);
      if (!this.fight) return;
      g.ui.toast(FREED.answer, 'info');
      // (never took the rumour: the old salt is still the one to tell)
      if (!this.heard) { await sleep(3200); if (this.fight) g.ui.toast(FREED.ready, 'info'); }
    }
  }
}
