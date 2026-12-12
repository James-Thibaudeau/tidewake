// The sounds of a dive (Phase 23.4), mixed into SoundSystem (audio.js): the world going
// dull as you go under (the sea, the wind, the rain and an island's birds through a low
// filter, footsteps and the rest through a gentler one), a low bed of water that deepens
// with you, the helmet's breath of bubbles, and the dive's own moments: over the side, the
// hose going taut, ducking into an air bell, the dial full, running low, the last bubbles,
// the haul up and breaking the surface, being set back at a bell, and what lives there
// (23.5: a card made, a jellyfish's bump, the moray coming out and its snap). These play on a bus
// of their own, past the filters: they are written as they sound under water. Made from
// the same noise and oscillators as the rest; no samples. The game's side is
// ashore/dive-play.js, which says how the dive stands each frame (setDive) and plays the
// moments by name. Nobody has listened to them yet.

// The sounds this file plays, for the jukebox's buttons.
export const DIVE_SOUNDS = ['dive-in', 'dive-breath', 'dive-hose', 'dive-bell', 'dive-filled', 'dive-low', 'dive-out', 'dive-haul', 'dive-back', 'dive-sight', 'dive-sting', 'dive-rear', 'dive-snap'];

// The muffle: where each filter sits under water (Hz), and how fast the world goes dull
// and comes back (seconds). Above water both stand wide open.
export const MUFFLE = { open: 20000, world: 420, near: 1500, down: 0.25, up: 0.12 };
// The helmet: seconds between breaths (and when low on air), and between the taps of the
// valve that say you are running low.
const BREATH = { each: 3.4, low: 2.1, tap: 4.5 };

const rand = (a, b) => a + Math.random() * (b - a);

export class DiveSounds {
  /** Called once from build(), before anything is connected to the buses: the two filters, the dive's own bus and the bed. */
  buildDive() {
    const c = this.ctx;
    const filter = (bus) => {
      const f = c.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = MUFFLE.open; f.Q.value = 0.5;
      bus.disconnect(); bus.connect(f); f.connect(this.master);
      return f;
    };
    this.worldMuffle = filter(this.amb);
    this.nearMuffle = filter(this.sfx);
    this.wet = c.createGain(); this.wet.gain.value = 0.9; this.wet.connect(this.master);
    // the water all round you: a low rumble, there only while you are under
    const bed = c.createBufferSource(), low = c.createBiquadFilter();
    bed.buffer = this.brown; bed.loop = true;
    low.type = 'lowpass'; low.frequency.value = 130;
    this.deepGain = c.createGain(); this.deepGain.gain.value = 0;
    bed.connect(low); low.connect(this.deepGain); this.deepGain.connect(this.wet);
    bed.start();
    this.diveNow = null;  // how the dive stands (setDive), or null above water
    this.breathT = 0; this.tapT = 0;
  }

  /**
   * How the dive stands, each frame from ashore/dive-play.js: { depth (metres down), low (the
   * dial is in the red), out (no air: the bubbles stop), bell (your helmet is in an air bell) },
   * or null once you are up.
   */
  setDive(d) {
    if (d && !this.diveNow) { this.breathT = 1.2; this.tapT = BREATH.tap; }
    this.diveNow = d || null;
  }

  /** Each frame, from update(): the muffle, the bed, and the helmet's breath while there is air. */
  updateDive(dt, t) {
    const d = this.diveNow, k = d ? MUFFLE.down : MUFFLE.up;
    this.worldMuffle.frequency.setTargetAtTime(d ? MUFFLE.world : MUFFLE.open, t, k);
    this.nearMuffle.frequency.setTargetAtTime(d ? MUFFLE.near : MUFFLE.open, t, k);
    this.deepGain.gain.setTargetAtTime(d ? 0.1 + 0.1 * Math.min(1, (d.depth || 0) / 30) : 0, t, 0.4);
    if (!d || d.out || !this.soundOn) return;
    this.breathT -= dt;
    if (this.breathT <= 0 && !d.bell) {
      this.breathT = (d.low ? BREATH.low : BREATH.each) * rand(0.9, 1.1);
      this.playDive('dive-breath', { low: d.low }, t + 0.02);
    }
    if (!d.low) { this.tapT = BREATH.tap; return; }
    this.tapT -= dt;
    if (this.tapT <= 0) { this.tapT = BREATH.tap; this.playDive('dive-low', { volume: 0.7 }, t + 0.02); }
  }

  /** Plays `name` if it is one of these and says so; audio.js asks here before the on-foot sounds. */
  playDive(name, opts, t) {
    const v = Math.min(1, opts.volume ?? 1);
    t += Math.max(0, opts.delay || 0);
    switch (name) {
      case 'dive-in': {
        // over the side: the splash closes over your head, a thump of water, and a cloud of bubbles going up
        this.wash(t, 0.55, { type: 'lowpass', freq: 2200, sweep: 260, vol: 0.3 * v, attack: 0.01 });
        this.tone(74, t + 0.05, 0.5, { type: 'sine', vol: 0.22 * v, attack: 0.03, glide: 46, dest: this.wet });
        this.bubbles(t + 0.15, 1.3, 16, [260, 900], 0.1 * v);
        return true;
      }
      case 'dive-breath': {
        // a breath out: the valve's small hiss, then bubbles off the helmet and away up (`opts.low`: short and quick)
        const n = opts.low ? 5 : 8, d = opts.low ? 0.4 : 0.7;
        this.wash(t, 0.22, { type: 'bandpass', freq: 1900, q: 1.2, vol: 0.035 * v, attack: 0.05 });
        this.bubbles(t + 0.12, d, n, [520, 1350], 0.06 * v);
        return true;
      }
      case 'dive-hose': {
        // the hose goes taut: a rubbery creak that climbs, and a dull knock on the copper as it stops you
        this.tone(96, t, 0.36, { type: 'triangle', vol: 0.12 * v, attack: 0.06, glide: 150, dest: this.wet });
        this.wash(t, 0.34, { type: 'bandpass', freq: 280, sweep: 560, q: 3, vol: 0.12 * v, attack: 0.08 });
        this.tone(230, t + 0.3, 0.1, { type: 'sine', vol: 0.16 * v, attack: 0.004, glide: 120, dest: this.wet });
        this.tone(690, t + 0.3, 0.05, { type: 'sine', vol: 0.03 * v, attack: 0.003, dest: this.wet });
        return true;
      }
      case 'dive-bell': {
        // your helmet comes up into a pocket of air: a hollow bloop, air rushing in, and the bell's own soft ring
        this.tone(210, t, 0.14, { type: 'sine', vol: 0.2 * v, attack: 0.008, glide: 430, dest: this.wet });
        this.wash(t + 0.08, 0.7, { type: 'bandpass', freq: 950, q: 0.8, vol: 0.07 * v, attack: 0.18 });
        this.tone(784, t + 0.1, 1.6, { type: 'sine', vol: 0.06 * v, attack: 0.01, dest: this.wet });
        this.tone(784 * 2.76, t + 0.1, 0.9, { type: 'sine', vol: 0.014 * v, attack: 0.01, dest: this.wet });
        return true;
      }
      case 'dive-filled': {
        // the dial is full: three bright notes going up, round as drops, and a few glad bubbles
        [880, 1109, 1319].forEach((f, i) => {
          this.tone(f, t + i * 0.13, 0.6, { type: 'sine', vol: 0.09 * v, attack: 0.008, dest: this.wet });
          this.tone(f * 2, t + i * 0.13, 0.25, { type: 'sine', vol: 0.02 * v, attack: 0.008, dest: this.wet });
        });
        this.bubbles(t + 0.35, 0.5, 5, [700, 1500], 0.045 * v);
        return true;
      }
      case 'dive-low': {
        // running low: the valve taps twice on the copper, and a thin strained hiss
        for (const at of [0, 0.2]) {
          this.tone(540, t + at, 0.09, { type: 'sine', vol: 0.15 * v, attack: 0.003, glide: 500, dest: this.wet });
          this.tone(1620, t + at, 0.05, { type: 'sine', vol: 0.04 * v, attack: 0.003, dest: this.wet });
        }
        this.wash(t + 0.3, 0.4, { type: 'bandpass', freq: 2600, q: 2.5, vol: 0.03 * v, attack: 0.1 });
        return true;
      }
      case 'dive-out': {
        // out of air: the last few bubbles, each slower and lower than the one before, and the hose taking up the slack
        [0, 0.16, 0.38, 0.7].forEach((at, i) => this.bubble(t + at, 900 - i * 170, 0.08 * v * (1 - i * 0.15)));
        this.tone(88, t + 0.95, 0.4, { type: 'sine', vol: 0.15 * v, attack: 0.01, glide: 52, dest: this.wet });
        this.wash(t + 0.95, 0.3, { type: 'lowpass', freq: 320, vol: 0.1 * v, attack: 0.01, buf: this.brown });
        return true;
      }
      case 'dive-haul': {
        // hauled up on the hose, `opts.dur` seconds: water rushing past faster and faster, the rope creaking, a
        // stream of bubbles, and then out into the air with a splash
        const d = Math.max(0.8, opts.dur ?? 1.6);
        this.wash(t, d + 0.1, { type: 'bandpass', freq: 240, sweep: 1500, q: 0.8, vol: 0.2 * v, attack: d * 0.75 });
        this.wash(t, d, { type: 'lowpass', freq: 160, sweep: 320, vol: 0.2 * v, attack: d * 0.6, buf: this.brown });
        for (const at of [0.05, 0.45, 0.8]) this.tone(150 + at * 60, t + at * d, 0.16, { type: 'triangle', vol: 0.07 * v, attack: 0.04, glide: 210 + at * 60, dest: this.wet });
        this.bubbles(t + 0.1, d - 0.1, Math.round(d * 12), [420, 1500], 0.06 * v);
        this.wash(t + d, 0.6, { type: 'highpass', freq: 1800, vol: 0.2 * v, attack: 0.01 });
        this.wash(t + d, 0.8, { type: 'lowpass', freq: 1300, sweep: 300, vol: 0.26 * v, attack: 0.02 });
        return true;
      }
      case 'dive-back': {
        // set back at the last bell: a swirl of water past your ears and a few bubbles
        this.wash(t, 0.45, { type: 'bandpass', freq: 700, sweep: 220, q: 1.2, vol: 0.16 * v, attack: 0.12 });
        this.bubbles(t + 0.2, 0.4, 5, [500, 1100], 0.06 * v);
        return true;
      }
      case 'dive-sight': {
        // something for the book: two round notes a fifth apart, and one small bubble
        this.tone(659, t, 0.7, { type: 'sine', vol: 0.1 * v, attack: 0.01, dest: this.wet });
        this.tone(988, t + 0.16, 0.9, { type: 'sine', vol: 0.09 * v, attack: 0.01, dest: this.wet });
        this.tone(988 * 2, t + 0.16, 0.3, { type: 'sine', vol: 0.02 * v, attack: 0.01, dest: this.wet });
        this.bubble(t + 0.5, 1200, 0.04 * v);
        return true;
      }
      case 'dive-sting': {
        // a jellyfish's bump: a soft wobble of a note falling away, and the water you were pushed through
        this.tone(520, t, 0.28, { type: 'sine', vol: 0.16 * v, attack: 0.005, glide: 210, dest: this.wet });
        this.tone(780, t + 0.02, 0.18, { type: 'triangle', vol: 0.05 * v, attack: 0.005, glide: 320, dest: this.wet });
        this.wash(t + 0.03, 0.35, { type: 'bandpass', freq: 600, sweep: 240, q: 1, vol: 0.1 * v, attack: 0.04 });
        return true;
      }
      case 'dive-rear': {
        // the moray comes out to look at you: gravel shifting, and a low note that rises (move)
        this.wash(t, 0.3, { type: 'bandpass', freq: 1400, q: 2, vol: 0.06 * v, attack: 0.03 });
        this.tone(110, t + 0.05, 0.7, { type: 'triangle', vol: 0.12 * v, attack: 0.1, glide: 165, dest: this.wet });
        return true;
      }
      case 'dive-snap': {
        // its jaws shut: a hard clack on water, and a swirl
        this.tone(900, t, 0.05, { type: 'square', vol: 0.07 * v, attack: 0.002, glide: 300, dest: this.wet });
        this.tone(180, t, 0.12, { type: 'sine', vol: 0.16 * v, attack: 0.003, glide: 90, dest: this.wet });
        this.wash(t + 0.03, 0.3, { type: 'bandpass', freq: 800, sweep: 300, q: 1, vol: 0.1 * v, attack: 0.03 });
        return true;
      }
      default: return false;
    }
  }

  /** One bubble: a round note that jumps up as it lets go. */
  bubble(t, f, vol) {
    this.tone(f, t, rand(0.05, 0.09), { type: 'sine', vol, attack: 0.006, glide: f * rand(1.45, 1.9), dest: this.wet });
  }

  /** `n` bubbles over `dur` seconds, between the two pitches: the small ones first and quickest. */
  bubbles(t, dur, n, [lo, hi], vol) {
    for (let i = 0; i < n; i++) this.bubble(t + (i / n) * dur * rand(0.85, 1.15), rand(lo, hi), vol * rand(0.5, 1));
  }

  /** Filtered noise on the dive's own bus (audio.js's noise() goes to the bus that is muffled). */
  wash(t, dur, { type = 'lowpass', freq = 800, q = 0.7, vol = 0.2, attack = 0.005, sweep = null, buf = this.white } = {}) {
    const c = this.ctx;
    const s = c.createBufferSource(); s.buffer = buf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
    const g = c.createGain();
    g.gain.value = 0; g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(this.wet);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }
}
