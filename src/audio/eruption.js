// The eruption's sounds (Phase 13), mixed into SoundSystem (audio.js): the first boom
// from over the horizon, a fireball's falling whistle and its splash, a hit on the hull,
// the mountain's flank coming down into the sea, and the town's bell. Made from the same
// noise and oscillators as the rest; no samples. Each takes opts.volume (0-1, by
// distance) and opts.delay in seconds. Nobody has listened to them yet.

export class EruptionSounds {
  /** Plays `name` if it is one of these and says so; audio.js asks here before the fireworks. */
  playEruption(name, opts, t) {
    const v = Math.min(1, opts.volume ?? 1);
    t += Math.max(0, opts.delay || 0);
    switch (name) {
      case 'boom': {
        // the mountain, far off: a deep thud that rolls on and on
        this.slowNoise(t, 5.5, { type: 'lowpass', freq: 140, sweep: 40, vol: 0.5 * v, attack: 0.04, fade: 1.4, buf: this.brown, dest: this.boomBus() });
        this.slowNoise(t + 0.15, 3.5, { type: 'lowpass', freq: 420, sweep: 90, vol: 0.18 * v, attack: 0.03, fade: 0.7 });
        this.tone(46, t, 2.6, { type: 'sine', vol: 0.16 * v, attack: 0.02, glide: 30 });
        return true;
      }
      case 'whistle': {
        // a fireball coming down: a falling whistle with a roar under it, `opts.dur` seconds long
        const d = Math.max(0.6, opts.dur ?? 3);
        this.tone(1500, t, d, { type: 'sine', vol: 0.05 * v, attack: 0.3, glide: 420 });
        this.noise(t, d, { type: 'bandpass', freq: 900, sweep: 300, q: 1.4, vol: 0.09 * v, attack: d * 0.7 });
        return true;
      }
      case 'fireball': {
        // a fireball hitting the water: a thump, a hiss of steam and a heavy splash
        this.tone(64, t, 0.45, { type: 'sine', vol: 0.3 * v, glide: 34 });
        this.noise(t, 1.0, { type: 'lowpass', freq: 1500, sweep: 320, vol: 0.28 * v, attack: 0.01 });
        this.slowNoise(t + 0.05, 2.4, { type: 'highpass', freq: 3200, vol: 0.1 * v, attack: 0.08, fade: 0.6 });
        return true;
      }
      case 'hullhit': {
        // one on deck: a crack of timber, then the crackle of the fire it starts
        this.noise(t, 0.18, { type: 'bandpass', freq: 900, q: 0.9, vol: 0.4 * v });
        this.tone(90, t, 0.35, { type: 'square', vol: 0.08 * v, glide: 50 });
        for (let i = 0; i < 9; i++) this.noise(t + 0.2 + i * 0.13 + Math.random() * 0.08, 0.05, { type: 'highpass', freq: 2500 + Math.random() * 2000, vol: 0.06 * v });
        return true;
      }
      case 'slide': {
        // the mountainside going into the sea: a long, grinding roar that swells, then a crash of water
        this.slowNoise(t, 7, { type: 'lowpass', freq: 90, sweep: 60, vol: 0.45 * v, attack: 2.2, fade: 2.5, buf: this.brown, dest: this.boomBus() });
        this.slowNoise(t + 0.6, 5.5, { type: 'bandpass', freq: 260, sweep: 140, q: 0.8, vol: 0.2 * v, attack: 1.8, fade: 1.8, buf: this.brown });
        this.slowNoise(t + 3.2, 4, { type: 'lowpass', freq: 1800, sweep: 400, vol: 0.22 * v, attack: 0.4, fade: 1.2 });
        return true;
      }
      case 'bell': {
        // the town's bell, rung and rung: `opts.n` strokes
        const n = opts.n ?? 4;
        for (let i = 0; i < n; i++) {
          const s = t + i * 1.1;
          this.tone(392, s, 2.6, { type: 'sine', vol: 0.09 * v, attack: 0.01 });
          this.tone(392 * 2.4, s, 1.4, { type: 'sine', vol: 0.03 * v, attack: 0.01 });
          this.tone(392 * 0.5, s, 2.2, { type: 'sine', vol: 0.04 * v, attack: 0.05 });
        }
        return true;
      }
      default: return false;
    }
  }
}
