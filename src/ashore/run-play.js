// The game's side of a boulder run (the rules are run.js, the look run-art.js):
// `enter()` as a level with a run is built, `update()` each frame before the
// ladders and the controller (while a run is on it returns the frame's events
// in the controller's place), `prompt()` for taking the idol (or, on a run with
// a mouth, setting off: run.prompt), `leave()` on the way out. It plays what happens: the ground shaking as the idol is lifted,
// the boulder's rumble (louder the nearer it is), dust where it smashes
// through things, a stumble, a splash, the boom as it jams in the gate, the
// score's stings (an avalanche has sounds and stings of its own, and snow where
// the boulder kicks up dust: VOICE); it pays the run's coins (once each, as everywhere), keeps
// the best tally on the island's record (state.ashore[id].run = { done, best, all })
// and, when the boulder has you, fades and puts everything back (to white, under
// snow, and you are dug out at `run.back`, the summit's lantern on Frostspire).
// A run with a plunge also starts when you step off the end of its mouth onto
// the ice (offTop, from slide.js's Sliding.watch); one with `rearm` is put back
// by itself once you climb that high again (the cornice back on the rim). Out
// between the horns ahead of an avalanche you come out white with powder, and
// shake it off (`powder`, `shake`: explorer-run.js). One that is `shut` lies
// snowed in until you are at its top (runSnow; `settle`): its coins aren't
// shown, nor counted in what is left on the island, till then. A level's `idol` or
// `keepsake` names what the first run out gives you, and its card.
import { ASHORE } from '../config.js';
import { BoulderRun, runAt, runMusic, runOffTop, runSnow } from './run.js';
import { buildRun } from './run-art.js';
import { runLean, dustWith } from '../explorer-run.js';
import { STYLES } from '../cosmetics.js';
import { LINES } from '../story-text.js';

const damp = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);
// shaking the snow off out between the horns: how long, and how many puffs a second come off you
const SHAKE = { time: 1.3, puffs: 7 };
// a run that is snowed in: how long the snow takes to clear as you reach the top, to close as you come down again, and to
// lie level once the run is over (s); and how far below `shut` nobody is still on their way down, and it closes at once (m)
const SNOW = { open: 1.4, shut: 0.8, over: 2.2, low: 15 };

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
    crack: 'crumble',
    gate: 'run-gate', flat: 'run-caught',
    dust: 'stone', fade: null,
  },
  // an avalanche: the cornice cracks, it roars, and everything it meets goes under with a thump
  avalanche: {
    off: [['snowCrack']],
    roll: ['snowRoar', {}],
    hit: [['snowThump']],
    smash: [['snowThump', { volume: 0.5 }]],
    caught: [['snowBury']],
    jam: [['snowBury', { settle: true }]],
    crack: 'snowThump',
    gate: 'avalanche-out', flat: 'avalanche-buried',
    dust: 'snow', fade: '#f4f8ff',   // (what it throws up, and the colour of the fade when it has you)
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
    this.powder = 0;       // how white with snow you are, out between the horns (1: all over)
    this.shakeT = -1;      // seconds into shaking it off (-1: not)
    this.snow = { lies: 'open', k: 0 };   // how the run lies (runSnow), and how much of the way the snow is over it (0-1)
    this._at = {};
  }

  /** How hard you are shaking the snow off (0-1), for the pose (explorer-run.js). */
  get shake() { return this.shakeT < 0 ? 0 : Math.sin(Math.PI * Math.min(1, this.shakeT / SHAKE.time)); }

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
    // (its art lies on the ground with no snow over it)
    this.art = buildRun(this.run, A.progress(A.island).coins, { ground: level.run.ground || level.groundAt });
    A.scene.add(this.art.group);
    this.snow = { lies: 'open', k: 0 };
    this.settle(0, A.ctl);
  }

  leave() {
    const ctl = this.ashore.ctl, plunge = !!this.run?.ride;
    this.art?.dispose();
    this.art = null; this.run = null; this.lean = 0; this.busy = false; this.pilot = null;
    this.dust(0); this.shakeT = -1;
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

  /** Snowed in: how the run lies with you where you are, and the snow on its way over it or off it. */
  settle(dt, ctl) {
    const A = this.ashore, B = this.run, S = this.snow, y = ctl.pos.y, lies = runSnow(B, y, S.lies);
    if (B.R.shut == null) return;
    const turned = lies !== S.lies, want = lies === 'open' ? 0 : 1, by = dt / SNOW[lies];
    S.lies = lies;
    // (at once as you land, once you are well down, and for whoever is on it already)
    if (dt === 0 || (lies === 'shut' && y < B.R.shut - SNOW.low) || B.state === 'run') S.k = want;
    else S.k = want > S.k ? Math.min(1, S.k + by) : Math.max(0, S.k - by);
    A.level.snowIn(S.k * S.k * (3 - 2 * S.k), lies);
    if (turned && A.active) A.game.ui.setAshore(A.nameOf(A.island), A.trip, A.remaining());
  }

  /** While something else carries you (a plain ride down the fall): only the snow over the run, and its art, go on. */
  aside(dt, t, ctl) {
    if (!this.run) return;
    this.settle(dt, ctl);
    this.art.update(dt, t, ctl, this.snow);
  }

  /** Coins of the run that have yet to pay, while they are there to be had (the island's count of what is left). */
  unpaid() { return this.snow.lies === 'open' ? this.owed() : 0; }

  /** …and all of them, under the snow or not. */
  owed() {
    if (!this.run) return 0;
    const paid = this.ashore.progress(this.ashore.island).coins;
    return this.run.coins.filter((c) => !paid.includes(c.c.id)).length;
  }

  /** What the music's director should know: null, or { close: 0-1, how near the boulder is; cue: the run's own, if it names one } (run.js: runMusic). */
  musicMoment() { return runMusic(this.run, this.ashore.ctl?.run); }

  /** White with snow, `k` of the way (0: none): the explorer's clothes and skin (explorer-run.js). */
  dust(k) {
    if (Math.abs(k - this.powder) < 1e-3 && (k > 0 || this.powder === 0)) return;
    this.powder = k;
    const ex = this.ashore.game.boat?.explorer;
    if (ex) dustWith(ex, k);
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

  /**
   * Lift the idol off its plinth, or go over the mouth's edge (or, from debug.js, set off wherever you stand).
   * `at`: where on a plunge you went over, if you stepped off the end (offTop).
   */
  begin(at = null) {
    const A = this.ashore, ctl = A.ctl, R = this.run?.R;
    if (!this.run || !ctl || !this.run.begin(ctl, at)) return false;
    this.sound(this.voice.off);
    document.body.classList.add('boulder-run');
    A.sliding.stop();
    this.dust(0); this.shakeT = -1;
    // (an avalanche: the cornice lets go behind you, in a burst of snow off the rim: the level drops it, frostspire.js)
    if (R.mouth && R.chaser === 'avalanche') A.feel.kick(R.mouth.x, R.mouth.y + 0.2, R.mouth.z, 'snow', { n: 16, power: 1 });
    return true;
  }

  /**
   * On foot, you have touched a slide `s` m down its path (slide.js, Sliding.watch): if it is this run's plunge
   * and you went over the top (a stride past where you set off, at most), it is the run that starts, not a plain
   * ride. Returns true if so. Lower down, or with the run already done, it is the ice slide's.
   */
  offTop(s) {
    if (!runOffTop(this.run, s) || this.busy || !this.ashore.ctl) return false;
    return this.begin(s);
  }

  /**
   * Put the run back as it was, with you beside the plinth or a step back from the mouth (after being caught;
   * debug.js); or where the run says you are dug out (`back`: on Frostspire the summit's lantern, which is then
   * the lantern you come back to).
   */
  restart() {
    const A = this.ashore, R = this.run?.R, ctl = A.ctl;
    if (!R || !ctl) return;
    this.run.reset();
    ctl.run = null;
    if (this.run.ride) ctl.ride = null;
    document.body.classList.remove('boulder-run');
    const at = R.back || runAt(R, this.run.from - 2.2, 0.9, 0, this._at);
    ctl.teleport(at.x, at.y + 0.1, at.z, at.yaw);
    A.cam?.snap(ctl, at.yaw);
    A.lastGroundY = ctl.pos.y;
    if (R.back) { A.checkpoint = { x: at.x, y: at.y, z: at.z, yaw: at.yaw }; A.checkpointId = null; }
    this.lean = 0;
    this.dust(0); this.shakeT = -1;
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
    // (done, and climbed back up to the top: everything is put back, the cornice on the rim and the snow gone from the trough)
    if (B.state === 'done' && B.R.rearm != null && ctl.grounded && ctl.pos.y > B.R.rearm && !this.busy) B.reset();
    // shaking the snow off, out between the horns: it comes off in puffs
    if (this.shakeT >= 0 && dt > 0) {
      this.shakeT += dt;
      const k = Math.min(1, this.shakeT / SHAKE.time);
      if (Math.floor((this.shakeT - dt) * SHAKE.puffs) < Math.floor(this.shakeT * SHAKE.puffs) && k < 0.9) A.feel.kick(ctl.pos.x, ctl.pos.y + 0.9, ctl.pos.z, 'snow', { n: 4, power: 0.6 });
      this.dust(1 - k * k * (3 - 2 * k));
      if (k >= 1) this.shakeT = -1;
    }
    const ev = this.busy ? null : B.update(dt, ctl, this.pilot && B.active ? this.pilot(dt) : input);
    const H = ctl.run;
    this.settle(dt, ctl);
    // the pose: lying back down a plunge (as on an ice slide: slide.js) or in a slide, pitched forward in a stumble, flat on your face under the boulder
    // (a slide ahead of an avalanche is posed whole by explorer-run.js: the figure is turned only for its plunge)
    const [want, rate] = runLean(H);
    this.lean = damp(this.lean, want, rate, dt);
    this.art.update(dt, t, ctl, this.snow);
    this.loom(H, t);
    if (!ev) return null;
    A.lastGroundY = ctl.pos.y;
    const p = ctl.pos, b = H?.boulder || B.boulder(), V = this.voice, dust = V.dust;
    // the boulder: a grinding you hear all the way down, and feel when it is close (an avalanche: its roar)
    if ((B.state === 'start' || B.state === 'plunge' || B.state === 'run' || (B.state === 'out' && B.jam < 0)) && (this.rumbleT -= dt) <= 0) {
      this.rumbleT = 0.21;
      g.audio.play(V.roll[0], { ...V.roll[1], volume: 0.45 + 0.75 * (H?.close || 0) });
      A.feel.kick(b.x, b.y - b.r, b.z, dust, { n: 2, power: 0.5 });
    }
    if (ev.ducked) g.audio.play('ladderSlide');
    if (ev.hit) {
      this.sound(V.hit);
      A.feel.kick(p.x, p.y, p.z, dust, { n: 7, power: 0.7 });
      g.boat.explorer.land(0.6);
    }
    if (ev.fell) {
      g.audio.play(ev.fell.look === 'crack' ? V.crack : 'splash', { volume: 0.7 });
      A.feel.kick(p.x, p.y, p.z, ev.fell.look === 'crack' ? dust : 'water', { n: 9, power: 0.8 });
    }
    if (ev.out) A.feel.kick(p.x, p.y, p.z, dust, { n: 4, power: 0.4 });
    for (const o of ev.smashed) {
      if (o.kind === 'gap') continue;
      const at = runAt(B.R, o.s, ((o.u0 ?? -B.R.half) + (o.u1 ?? B.R.half)) / 2, 0.6, this._at);
      this.sound(V.smash);
      A.feel.kick(at.x, at.y, at.z, dust, { n: 8, power: 1 });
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
      A.feel.kick(p.x, p.y, p.z, dust, { n: 10, power: 1 });
      if (g.ui.touch) try { navigator.vibrate?.(60); } catch { /* no buzz here */ }
    }
    if (ev.over) this.again();
    if (ev.jammed) {
      const at = runAt(B.R, B.R.gate - 0.6, 0, 1.2, this._at);
      this.sound(V.jam);
      g.audio.musicPhrase?.(V.gate);
      A.feel.kick(at.x, at.y, at.z, dust, { n: 14, power: 1 });
      A.feel.kick(at.x, at.y + 1.4, at.z, dust, { n: 10, power: 1 });
      // (the powder rolls on out over you where you sit, and leaves you white from hat to boots)
      if (B.R.chaser === 'avalanche') this.dust(1);
    }
    if (ev.done) this.finish();
    return ev;
  }

  /** Flattened (or buried): a fade, and you are back at the plinth with the idol on it, or at the top. Nothing is lost. */
  async again() {
    const A = this.ashore, g = A.game, level = A.level, V = this.voice;
    this.busy = true;
    await g.ui.fade(1, 0.35, V.fade);
    if (A.level === level && this.run) {
      const R = this.run.R;
      this.restart();
      g.ui.toast(LINES[R.chaser === 'avalanche' ? 'runBuried' : R.idol ? 'runFlatIdol' : 'runFlat'], 'info');
    }
    this.busy = false;
    await g.ui.fade(0, 0.4);
  }

  /** Through the gate with the idol (or out between the horns): the tally, and the best kept. */
  finish() {
    const A = this.ashore, g = A.game, B = this.run, R = B.R, rec = this.record(), all = B.coins.length, ctl = A.ctl;
    document.body.classList.remove('boulder-run');
    const best = B.tally > rec.best;
    rec.done = true; rec.best = Math.max(rec.best, B.tally);
    if (all && B.tally === all) rec.all = true; // (every coin in one run: the island's picture on the chart gets a star, ui/landmarks.js)
    g.audio.play('fanfare');
    const title = LINES[R.chaser === 'avalanche' ? 'runOutHorns' : R.idol ? 'runOutIdol' : 'runOut'];
    g.ui.banner(title, all ? `${B.tally} of ${all} coins${B.tally === all ? ': every one!' : best ? ': your best run' : ''}` : 'Out in one piece');
    // (on your feet again white with snow: shake it off)
    if (this.powder > 0) this.shakeT = 0;
    // (the bottom is where you would come back to now, not a lantern you left far above: as at the foot of an ice slide)
    const d = A.level.fallBack?.down;
    if (d && ctl && A.checkpoint.y - ctl.pos.y > 3) { A.checkpoint = { x: d.x, y: d.y, z: d.z, yaw: d.yaw }; A.checkpointId = null; }
    g.saveVoyage();
    // a level's idol may be something to keep (level.idol: Tumbledown Key's goes on a cord; level.keepsake: Frostspire's
    // parka), the first time out
    const gift = A.level.idol || A.level.keepsake, prize = STYLES.find((s) => s.id === gift?.cosmetic);
    if (prize && g.unlockCosmetic(prize.id, 'idol')) g.ui.showFound({ eyebrow: A.island.name, title: gift.title || title, items: [{ icon: 'needle', name: prize.name, text: LINES[gift.line || 'idol'] }], main: 'Onward' });
  }
}
