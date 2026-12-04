// The rival captain's sounds, mixed into SoundSystem (audio.js): the kraken (the boil
// before a tentacle comes up, the tentacle rising, its slam, being caught, the
// tentacles shrinking from the lantern), a race buoy's bell and Sable's distress
// flare. Made from the same noise and oscillators as the rest; no samples. Each
// takes opts.volume (0-1, by distance). Nobody has listened to them yet.

// a buoy's bell: a struck bell's partials, as [ratio, share of the level, seconds it rings]
const BELL = [[1, 1, 2.2], [2, 0.5, 1.5], [2.76, 0.42, 1.0], [4.07, 0.22, 0.6], [5.4, 0.14, 0.35]];

export class RivalSounds {
  /** A bubble: a short sine that jumps up in pitch. */
  blip(t, freq, vol) {
    this.tone(freq, t, 0.09, { type: 'sine', vol, attack: 0.008, glide: freq * 2.2 });
  }

  /** One stroke of the buoy's bell at `f` Hz: a clank of the clapper, then the ring. */
  bellStroke(t, f, vol) {
    this.noise(t, 0.04, { type: 'bandpass', freq: f * 3.2, q: 1.5, vol: vol * 0.5, attack: 0.002 });
    for (const [ratio, share, ring] of BELL) this.tone(f * ratio, t, ring, { type: 'sine', vol: vol * share, attack: 0.004 });
  }

  /** Plays `name` if it is one of these and says so; audio.js asks here first. `key` is the score's key, as a ratio. */
  playRival(name, opts, t, key) {
    const v = Math.min(1, opts.volume ?? 1);
    switch (name) {
      case 'boil': {
        // the sea boiling where a tentacle will come up: a low simmer that grows, and bubbles breaking
        this.slowNoise(t, 2.4, { type: 'bandpass', freq: 240, sweep: 520, q: 1.1, vol: 0.5 * v, attack: 1.8, fade: 0.25, buf: this.brown });
        for (let i = 0; i < 11; i++) {
          const u = Math.random();
          this.blip(t + 0.15 + (1 - u * u) * 1.9, 170 + Math.random() * 260, (0.06 + 0.06 * Math.random()) * v);
        }
        return true;
      }
      case 'tentacle': {
        // a tentacle coming up out of the sea: a groan from below, and water pouring off it
        this.tone(44, t, 1.35, { type: 'sine', vol: 0.15 * v, attack: 0.35, glide: 78 });
        this.tone(66, t + 0.05, 1.2, { type: 'sawtooth', vol: 0.03 * v, attack: 0.4, glide: 117 });
        this.noise(t, 1.3, { type: 'lowpass', freq: 320, sweep: 2100, vol: 0.15 * v, attack: 0.55 });
        this.slowNoise(t + 0.5, 1.5, { type: 'highpass', freq: 3600, vol: 0.07 * v, attack: 0.3, fade: 0.35 });
        for (let i = 0; i < 6; i++) this.blip(t + 0.1 + Math.random() * 0.9, 220 + Math.random() * 300, 0.035 * v);
        return true;
      }
      case 'krakenslam': {
        // the tentacle coming down flat on the sea: a slap, a thump you feel, and the spray falling back
        this.noise(t, 0.12, { type: 'bandpass', freq: 750, q: 0.8, vol: 0.34 * v, attack: 0.002 });
        this.tone(56, t, 0.95, { type: 'sine', vol: 0.34 * v, glide: 27 });
        this.noise(t, 0.6, { type: 'lowpass', freq: 240, vol: 0.32 * v, buf: this.brown });
        this.noise(t + 0.02, 1.5, { type: 'lowpass', freq: 1700, sweep: 260, vol: 0.29 * v, attack: 0.03 });
        this.slowNoise(t + 0.25, 2.4, { type: 'bandpass', freq: 2600, sweep: 800, q: 0.6, vol: 0.13 * v, attack: 0.25, fade: 0.5 });
        return true;
      }
      case 'caught': {
        // a slam on your own deck: a wet thud, timber complaining, and a gulp of water going down
        this.tone(96, t, 0.6, { type: 'sine', vol: 0.4 * v, glide: 32 });
        this.noise(t, 0.85, { type: 'lowpass', freq: 1100, sweep: 150, vol: 0.46 * v, attack: 0.004 });
        this.tone(170, t + 0.04, 0.3, { type: 'square', vol: 0.05 * v, glide: 70 });
        for (let i = 0; i < 7; i++) this.blip(t + 0.3 + i * 0.11 + Math.random() * 0.05, 330 - i * 28, 0.06 * v);
        return true;
      }
      case 'recoil': {
        // the lantern held up: a bright ring of light, and the tentacles sliding back under
        for (const [i, r] of [1, 1.5, 2].entries()) this.tone(1175 * key * r, t + i * 0.05, 0.7, { type: 'sine', vol: 0.05 * v, attack: 0.01 });
        this.noise(t, 0.45, { type: 'highpass', freq: 5600, vol: 0.05 * v, attack: 0.02 });
        this.tone(120, t + 0.12, 0.9, { type: 'sine', vol: 0.14 * v, attack: 0.1, glide: 42 });
        this.noise(t + 0.1, 1.0, { type: 'lowpass', freq: 1300, sweep: 220, vol: 0.2 * v, attack: 0.18 });
        for (let i = 0; i < 5; i++) this.blip(t + 0.5 + Math.random() * 0.6, 200 + Math.random() * 200, 0.03 * v);
        return true;
      }
      case 'buoy': {
        // a race buoy's bell, in the score's key: one stroke as the swell rocks it, two good ones as you round it
        const f = 587.33 * key;
        if (opts.pass) { this.bellStroke(t, f, 0.065 * v); this.bellStroke(t + 0.17, f, 0.075 * v); }
        else this.bellStroke(t, f, 0.05 * v);
        return true;
      }
      case 'flare': {
        // a distress flare: the fuse spits, it hisses up, pops alight and burns with a fizz
        this.noise(t, 0.16, { type: 'highpass', freq: 3400, vol: 0.12 * v, attack: 0.004 });
        this.noise(t + 0.05, 1.3, { type: 'bandpass', freq: 1700, sweep: 5200, q: 2, vol: 0.24 * v, attack: 0.12 });
        this.tone(880, t + 0.08, 1.2, { type: 'sine', vol: 0.03 * v, attack: 0.2, glide: 2200 });
        const p = t + 1.3;
        this.noise(p, 0.16, { type: 'bandpass', freq: 1300, q: 0.8, vol: 0.4 * v, attack: 0.002 });
        this.tone(190, p, 0.28, { type: 'sine', vol: 0.22 * v, glide: 70 });
        this.slowNoise(p + 0.03, 4, { type: 'highpass', freq: 4300, vol: 0.085 * v, attack: 0.05, fade: 1.3 });
        for (let i = 0; i < 12; i++) this.noise(p + 0.15 + Math.random() * 2.6, 0.04, { type: 'highpass', freq: 3000 + Math.random() * 3000, vol: 0.05 * v });
        return true;
      }
      default: return false;
    }
  }
}
