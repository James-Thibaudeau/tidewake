// The game's side of a boulder run (the rules are run.js, the look run-art.js):
// `enter()` as a level with a run is built, `update()` each frame before the
// ladders and the controller (while a run is on it returns the frame's events
// in the controller's place), `prompt()` for taking the idol (or, on a run with
// a mouth, setting off: run.prompt), `leave()` on the way out. It plays what happens: the ground shaking as the idol is lifted,
// the boulder's rumble (louder the nearer it is), dust where it smashes
// through things, a stumble, a splash, the boom as it jams in the gate, the
// score's stings (an avalanche has sounds and stings of its own: VOICE); it pays the run's coins (once each, as everywhere), keeps
// the best tally on the island's record (state.ashore[id].run = { done, best, all })
// and, when the boulder has you, fades and puts everything back.
import { ASHORE } from '../config.js';
import { BoulderRun, runAt } from './run.js';
import { buildRun } from './run-art.js';
import { runLean } from '../explorer-run.js';
import { STYLES } from '../cosmetics.js';
import { LINES } from '../story-text.js';

const damp = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);

// What a run sounds like, by what is behind you (run.chaser). Each is a list of [name, opts] for
// audio.play: setting off, the sound kept coming while it chases (louder the nearer it is), a
// mistake, something it goes over, caught, and stopped at the gate; then the score's two stings.
const VOICE = {
  boulder: {
    off: [['treasure'], ['crumble', { volume: 1, fall: true }], ['rumble']],
    roll: ['boulderRoll', { kind: 'stone' }],
    hit: [['pinch'], ['land', { surface: 'wood', volume: 1 }]],
    smash: [['crumble', { volume: 0.5 }]],
    caught: [['boulderSeat'], ['slam', { volume: 0.5 }]],
    jam: [['boulderSeat'], ['crumble', { volume: 1, fall: true }], ['rumble']],
    gate: 'run-gate', flat: 'run-caught',
  },
  // an avalanche: the cornice cracks, it roars, and everything it meets goes under with a thump
  avalanche: {
    off: [['snowCrack']],
    roll: ['snowRoar', {}],
    hit: [['snowThump']],
    smash: [['snowThump', { volume: 0.5 }]],
    caught: [['snowBury']],
    jam: [['snowBury', { settle: true }]],
    gate: 'avalanche-out', flat: 'avalanche-buried',
  },
};

export class Running {
  constructor(ashore) {
    this.ashore = ashore;
    this.run = null;       // the level's BoulderRun, if it has a run
    this.art = null;
    this.lean = 0;         // how far the explorer lies back (−, a slide) or pitches forward (+, a stumble; flat on their face), eased
    this.rumbleT = 0;
    this.shade = 0;        // how dark the bottom of the screen is (0-1)
    this.busy = false;     // fading out after being caught
    this.pilot = null;     // a test runner playing in the player's place (debug.js: runPilot)
    this._at = {};
  }

  /** Is a run on? (The controller rests, and there are no prompts.) */
  get active() { return !!this.run?.active; }

  /** The island's saved record of its run. */
  record() {
    const P = this.ashore.progress(this.ashore.island);
    return (P.run ||= { done: false, best: 0 });
  }

  /** A level has been built: its run, if it has one, and what it looks like. */
  enter(level) {
    const A = this.ashore;
    this.leave();
    if (!level.run) return;
    this.run = new BoulderRun(level, ASHORE);
    this.record();
    this.art = buildRun(this.run, A.progress(A.island).coins, { ground: level.groundAt });
    A.scene.add(this.art.group);
  }

  leave() {
    const ctl = this.ashore.ctl, plunge = !!this.run?.ride;
    this.art?.dispose();
    this.art = null; this.run = null; this.lean = 0; this.busy = false; this.pilot = null;
    if (ctl) { ctl.run = null; if (plunge) ctl.ride = null; }
    document.body.classList.remove('boulder-run');
    this.loom(null, 0);
  }

  /** The screen darkens from below as the boulder closes, throbbing when it is nearly on you. */
  loom(H, t) {
    const k = H && (H.state === 'run' || H.state === 'caught') ? H.close : 0;
    const v = k <= 0.02 ? 0 : Math.min(1, k * (0.85 + 0.15 * Math.sin(t * (8 + 8 * k))));
    if (Math.abs(v - this.shade) < 0.004 && (v > 0 || this.shade === 0)) return;
    this.shade = v;
    this.shadeEl ||= document.getElementById('chaseShade');
    if (this.shadeEl) this.shadeEl.style.opacity = v.toFixed(3);
  }

  /** Coins of the run that have yet to pay (the island's count of what is left). */
  unpaid() {
    if (!this.run) return 0;
    const paid = this.ashore.progress(this.ashore.island).coins;
    return this.run.coins.filter((c) => !paid.includes(c.c.id)).length;
  }

  /** What the music's director should know: null, or { close: 0-1, how near the boulder is; cue: the run's own, if it names one }. */
  musicMoment() {
    const st = this.run?.state;
    return st === 'start' || st === 'plunge' || st === 'run' ? { close: this.ashore.ctl?.run?.close || 0, cue: this.run.R.cue || null } : null;
  }

  /** This run's sounds (VOICE). */
  get voice() { return VOICE[this.run?.R.chaser] || VOICE.boulder; }

  sound(list) { for (const [name, opts] of list) this.ashore.game.audio.play(name, opts); }

  /** The prompt by the plinth, or at the mouth. */
  prompt(ctl) {
    if (!this.run?.near(ctl) || this.busy) return null;
    const R = this.run.R;
    return { prompt: R.prompt || (R.idol ? 'Take the idol' : 'Set off'), action: () => this.begin() };
  }

  /** Lift the idol off its plinth, or go over the mouth's edge (or, from debug.js, set off wherever you stand). */
  begin() {
    const A = this.ashore, ctl = A.ctl;
    if (!this.run || !ctl || !this.run.begin(ctl)) return false;
    this.sound(this.voice.off);
    document.body.classList.add('boulder-run');
    A.sliding.stop();
    return true;
  }

  /** Put the run back as it was, with you beside the plinth or a step back from the mouth (after being caught; debug.js). */
  restart() {
    const A = this.ashore, R = this.run?.R, ctl = A.ctl;
    if (!R || !ctl) return;
    this.run.reset();
    ctl.run = null;
    if (this.run.ride) ctl.ride = null;
    document.body.classList.remove('boulder-run');
    const at = runAt(R, this.run.from - 2.2, 0.9, 0, this._at);
    ctl.teleport(at.x, at.y + 0.1, at.z, at.yaw);
    A.cam?.snap(ctl, at.yaw);
    A.lastGroundY = ctl.pos.y;
    this.lean = 0;
  }

  /**
   * Once a frame. input: { stickX, stickY, jumpPressed, duck, touch }. Returns
   * null when no run is on, or the frame's events as the controller gives them
   * ({ jumped, landed, splashed, tag }).
   */
  update(dt, t, ctl, input) {
    const B = this.run;
    if (!B) return null;
    const A = this.ashore, g = A.game;
    const ev = this.busy ? null : B.update(dt, ctl, this.pilot && B.active ? this.pilot(dt) : input);
    const H = ctl.run;
    // the pose: lying back down a plunge (as on an ice slide: slide.js) or in a slide, pitched forward in a stumble, flat on your face under the boulder
    // (a slide ahead of an avalanche is posed whole by explorer-run.js: the figure is turned only for its plunge)
    const [want, rate] = runLean(H);
    this.lean = damp(this.lean, want, rate, dt);
    this.art.update(dt, t, ctl);
    this.loom(H, t);
    if (!ev) return null;
    A.lastGroundY = ctl.pos.y;
    const p = ctl.pos, b = H?.boulder || B.boulder(), V = this.voice;
    // the boulder: a grinding you hear all the way down, and feel when it is close (an avalanche: its roar)
    if ((B.state === 'start' || B.state === 'plunge' || B.state === 'run' || (B.state === 'out' && B.jam < 0)) && (this.rumbleT -= dt) <= 0) {
      this.rumbleT = 0.21;
      g.audio.play(V.roll[0], { ...V.roll[1], volume: 0.45 + 0.75 * (H?.close || 0) });
      A.feel.kick(b.x, b.y - b.r, b.z, 'stone', { n: 2, power: 0.5 });
    }
    if (ev.ducked) g.audio.play('ladderSlide');
    if (ev.hit) {
      this.sound(V.hit);
      A.feel.kick(p.x, p.y, p.z, 'stone', { n: 7, power: 0.7 });
      g.boat.explorer.land(0.6);
    }
    if (ev.fell) {
      g.audio.play(ev.fell.look === 'crack' ? 'crumble' : 'splash', { volume: 0.7 });
      A.feel.kick(p.x, p.y, p.z, ev.fell.look === 'crack' ? 'stone' : 'water', { n: 9, power: 0.8 });
    }
    if (ev.out) A.feel.kick(p.x, p.y, p.z, 'stone', { n: 4, power: 0.4 });
    for (const o of ev.smashed) {
      if (o.kind === 'gap') continue;
      const at = runAt(B.R, o.s, ((o.u0 ?? -B.R.half) + (o.u1 ?? B.R.half)) / 2, 0.6, this._at);
      this.sound(V.smash);
      A.feel.kick(at.x, at.y, at.z, 'stone', { n: 8, power: 1 });
    }
    // coins: each pays once; one that has paid still counts towards the run's tally
    if (ev.coins.length) {
      const rec = A.progress(A.island);
      for (const c of ev.coins) {
        A.coinRun = t - (A.coinAt ?? -9) < 1.6 ? A.coinRun + 1 : 0;
        A.coinAt = t;
        g.audio.play('chime', { n: A.coinRun });
        if (rec.coins.includes(c.id)) continue;
        rec.coins.push(c.id);
        g.state.cargo += c.value || 1; A.trip += c.value || 1;
      }
      g.ui.setAshore(A.island.name, A.trip, A.remaining());
      A.saveT = 0.4;
    }
    if (ev.caught) {
      this.sound(V.caught);
      g.audio.musicPhrase?.(V.flat);
      A.feel.kick(p.x, p.y, p.z, 'stone', { n: 10, power: 1 });
      if (g.ui.touch) try { navigator.vibrate?.(60); } catch { /* no buzz here */ }
    }
    if (ev.over) this.again();
    if (ev.jammed) {
      const at = runAt(B.R, B.R.gate - 0.6, 0, 1.2, this._at);
      this.sound(V.jam);
      g.audio.musicPhrase?.(V.gate);
      A.feel.kick(at.x, at.y, at.z, 'stone', { n: 14, power: 1 });
      A.feel.kick(at.x, at.y + 1.4, at.z, 'stone', { n: 10, power: 1 });
    }
    if (ev.done) this.finish();
    return ev;
  }

  /** Flattened: a fade, and you are back at the plinth with the idol on it. Nothing is lost. */
  async again() {
    const A = this.ashore, g = A.game, level = A.level;
    this.busy = true;
    await g.ui.fade(1, 0.35);
    if (A.level === level && this.run) {
      this.restart();
      g.ui.toast(this.run.R.idol ? 'Flattened! The idol is back on its plinth.' : 'Flattened! Back to the top.', 'info');
    }
    this.busy = false;
    await g.ui.fade(0, 0.4);
  }

  /** Through the gate with the idol: the tally, and the best kept. */
  finish() {
    const A = this.ashore, g = A.game, B = this.run, rec = this.record(), all = B.coins.length;
    document.body.classList.remove('boulder-run');
    const best = B.tally > rec.best;
    rec.done = true; rec.best = Math.max(rec.best, B.tally);
    if (all && B.tally === all) rec.all = true; // (every coin in one run: the island's picture on the chart gets a star, ui/landmarks.js)
    g.audio.play('fanfare');
    g.ui.banner(B.R.idol ? 'The idol is yours' : 'Down in one piece', all ? `${B.tally} of ${all} coins${B.tally === all ? ': every one!' : best ? ': your best run' : ''}` : 'Out in one piece');
    g.saveVoyage();
    // a level's idol may be something to keep (level.idol: Tumbledown Key's goes on a cord), the first time out
    const prize = STYLES.find((s) => s.id === A.level.idol?.cosmetic);
    if (prize && g.unlockCosmetic(prize.id, 'idol')) g.ui.showFound({ eyebrow: A.island.name, title: 'The idol is yours', items: [{ icon: 'needle', name: prize.name, text: LINES.idol }], main: 'Onward' });
  }
}
