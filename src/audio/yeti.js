// The Yeti's sounds (Phase 20), mixed into SoundSystem (audio.js): his voice (the wail,
// mournful far off and raw near; the happy call when he is free, and the answer from
// across the ice; a grumpy roar; a laugh like a great huff) and the fight's (a snowball's
// whoosh and splat, the great roller, a rope whipping back). Made from the same noise and
// oscillators as the rest; no samples. Each takes opts.volume (0-1, by distance) and
// opts.delay in seconds. Funny, never scary. Nobody has listened to them yet.

// The sounds this file plays, for the jukebox's buttons.
export const YETI_SOUNDS = ['yeti-wail', 'yeti-call', 'yeti-roar', 'yeti-huff', 'snow-whoosh', 'snow-splat', 'snow-roll', 'rope-whip'];

// His vowels: the two formants that make a voice say oo, oh or ah, in Hz.
const VOWELS = { oo: [330, 820], oh: [480, 900], ah: [720, 1180], uh: [600, 1050] };

export class YetiSounds {
  /** Plays `name` if it is one of these and says so; audio.js asks here before the on-foot sounds. */
  playYeti(name, opts, t) {
    const v = Math.min(1, opts.volume ?? 1);
    t += Math.max(0, opts.delay || 0);
    switch (name) {
      case 'yeti-wail': {
        // calling for help: a rise to a long note and a slow sigh down. `opts.near` 0 is far off
        // (soft, dark, an echo off the ice: mournful), 1 right there (open, rough and breathy: raw)
        const n = Math.max(0, Math.min(1, opts.near ?? 1));
        this.yetiVoice(t, [[0, 196], [0.5, 294], [1.5, 287], [2.3, 233], [3.0, 185]], {
          vowels: n > 0.5 ? ['oo', 'ah', 'oh', 'oo'] : ['oo', 'oh', 'oo'],
          vol: (0.13 + 0.15 * n) * v, bright: 650 + 2600 * n, rough: 0.55 * n, breath: 0.06 + 0.16 * n,
          vib: 18 + 14 * n, echo: 0.55 * (1 - n), attack: 0.3, release: 0.9,
        });
        return true;
      }
      case 'yeti-call': {
        // free: a whoop up and a yodel at the top, and from far across the ice another answers
        const shape = [[0, 220], [0.28, 392], [0.42, 587], [0.56, 440], [0.72, 587], [1.3, 554], [1.7, 494]];
        this.yetiVoice(t, shape, { vowels: ['oo', 'ah', 'oh', 'ah', 'oh'], vol: 0.25 * v, bright: 2800, rough: 0.12, breath: 0.08, vib: 26, attack: 0.08, release: 0.45 });
        if (opts.answer !== false) {
          const far = shape.map(([at, f]) => [at, f * 1.12]);
          this.yetiVoice(t + 2.1, far, { vowels: ['oo', 'oh', 'oo', 'oh', 'oo'], vol: 0.09 * v, bright: 760, breath: 0.05, vib: 22, echo: 0.6, attack: 0.12, release: 0.5 });
        }
        return true;
      }
      case 'yeti-roar': {
        // cross, not fearsome: a short RAWR that rises, rumbles and grumbles off
        this.yetiVoice(t, [[0, 150], [0.16, 205], [0.6, 165], [1.05, 110]], { vowels: ['ah', 'ah', 'uh'], vol: 0.24 * v, bright: 2200, rough: 0.9, breath: 0.22, vib: 10, attack: 0.05, release: 0.4 });
        this.noise(t, 0.5, { type: 'lowpass', freq: 220, vol: 0.18 * v, attack: 0.04, buf: this.brown });
        return true;
      }
      case 'yeti-huff': {
        // his laugh, a great huff: four ho's tumbling down and a long happy hoo
        const ho = [[0, 262], [0.21, 247], [0.4, 233], [0.58, 220]];
        for (const [at, f] of ho) {
          this.yetiVoice(t + at, [[0, f], [0.15, f * 0.9]], { vowels: ['ah', 'oh'], vol: 0.18 * v, bright: 1800, rough: 0.35, breath: 0.4, vib: 0, attack: 0.02, release: 0.1 });
          this.noise(t + at, 0.14, { type: 'bandpass', freq: 900, q: 0.8, vol: 0.05 * v, attack: 0.01 });
        }
        this.yetiVoice(t + 0.8, [[0, 247], [0.25, 262], [0.8, 208]], { vowels: ['oh', 'oo'], vol: 0.16 * v, bright: 1600, rough: 0.2, breath: 0.25, vib: 20, attack: 0.05, release: 0.4 });
        return true;
      }
      case 'snow-whoosh': {
        // a snowball leaving his hand: a rush of air that rises and falls away
        this.noise(t, 0.45, { type: 'bandpass', freq: 320, sweep: 1700, q: 1.3, vol: 0.26 * v, attack: 0.14 });
        this.noise(t + 0.1, 0.35, { type: 'lowpass', freq: 500, sweep: 160, vol: 0.08 * v, attack: 0.08, buf: this.brown });
        return true;
      }
      case 'snow-splat': {
        // a snowball coming down: a soft thump and a crunchy splat; `opts.hit` on you, a wetter
        // cartoon plop on top; `opts.big` the roller breaking up
        const k = opts.big ? 1.4 : 1;
        this.tone(140 / k, t, 0.2 * k, { type: 'sine', vol: 0.28 * v, glide: 55 / k });
        this.noise(t, 0.28 * k, { type: 'lowpass', freq: 2600, sweep: 300, vol: 0.3 * v, attack: 0.004 });
        for (let i = 0; i < 6 * k; i++) this.noise(t + 0.01 + Math.random() * 0.14 * k, 0.04, { type: 'highpass', freq: 2800 + Math.random() * 2400, vol: 0.06 * v });
        if (opts.hit) this.tone(620, t + 0.02, 0.16, { type: 'sine', vol: 0.12 * v, attack: 0.005, glide: 190 });
        return true;
      }
      case 'snow-roll': {
        // the great roller coming at you across the plateau, `opts.dur` seconds: a crunching rumble
        const d = Math.max(0.6, opts.dur ?? 2);
        this.slowNoise(t, d, { type: 'lowpass', freq: 180, sweep: 260, vol: 0.26 * v, attack: d * 0.4, fade: d / 3, buf: this.brown });
        for (let i = 0; i < d * 9; i++) this.noise(t + Math.random() * d, 0.05, { type: 'bandpass', freq: 1400 + Math.random() * 1600, q: 1.2, vol: 0.04 * v * Math.min(1, 0.3 + i / (d * 6)) });
        return true;
      }
      case 'rope-whip': {
        // a knot let go: the rope whips back across the snow with a crack, and lands slack
        this.noise(t, 0.18, { type: 'bandpass', freq: 500, sweep: 3600, q: 2, vol: 0.22 * v, attack: 0.1 });
        this.noise(t + 0.16, 0.05, { type: 'highpass', freq: 3800, vol: 0.32 * v, attack: 0.002 });
        this.noise(t + 0.22, 0.14, { type: 'lowpass', freq: 700, vol: 0.16 * v, attack: 0.004 });
        this.tone(92, t + 0.22, 0.16, { type: 'sine', vol: 0.12 * v, glide: 60 });
        return true;
      }
      default: return false;
    }
  }

  /**
   * One sung note of his: `shape` is [seconds, Hz] points the pitch glides through, `vowels`
   * spread evenly over it. Two sawtooths and a sine an octave down through the vowel's two
   * formants and a lowpass at `bright`; `rough` is a growl (a 31 Hz flutter of the level),
   * `breath` air through the same vowel, `vib` cents of vibrato that come in after the start,
   * `echo` how much of it goes to a slow echo off the ice.
   */
  yetiVoice(t, shape, { vowels = ['oo'], vol = 0.2, bright = 2400, rough = 0, breath = 0, vib = 20, echo = 0, attack = 0.1, release = 0.4 } = {}) {
    const c = this.ctx, end = shape[shape.length - 1][0];
    const rel = Math.min(release, end - attack - 0.01), stop = t + end + 0.1;
    const env = c.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vol, t + attack);
    env.gain.setValueAtTime(vol, t + end - rel);
    env.gain.linearRampToValueAtTime(0, t + end);
    // the throat: two sawtooths a little apart, and a sine under them for his chest
    const throat = c.createGain();
    throat.gain.setValueAtTime(1 - rough * 0.5, t);
    const lfo = c.createOscillator(), depth = c.createGain();
    lfo.frequency.value = 5.2;
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(vib, t + Math.min(0.5, end * 0.4));
    lfo.connect(depth);
    const oscs = [['sawtooth', 1, -7, 0.5], ['sawtooth', 1, 7, 0.5], ['sine', 0.5, 0, 0.6]].map(([type, k, cents, g]) => {
      const o = c.createOscillator(), lvl = c.createGain();
      o.type = type; o.detune.value = cents; lvl.gain.value = g;
      o.frequency.setValueAtTime(shape[0][1] * k, t);
      for (const [at, f] of shape.slice(1)) o.frequency.exponentialRampToValueAtTime(f * k, t + at);
      depth.connect(o.detune);
      o.connect(lvl); lvl.connect(throat);
      return o;
    });
    if (rough > 0) {
      const growl = c.createOscillator(), amt = c.createGain();
      growl.frequency.value = 31; amt.gain.value = rough * 0.5;
      growl.connect(amt); amt.connect(throat.gain);
      oscs.push(growl);
    }
    if (breath > 0) {
      const air = c.createBufferSource(), lvl = c.createGain();
      air.buffer = this.white; air.loop = true; lvl.gain.value = breath * 2.5;
      air.connect(lvl); lvl.connect(throat);
      air.start(t, Math.random() * 1.5); air.stop(stop);
    }
    // the mouth: the vowel's two formants, a little of the throat straight through, and a lowpass
    const f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), g2 = c.createGain(), dry = c.createGain(), lp = c.createBiquadFilter();
    f1.type = 'bandpass'; f1.Q.value = 4; f2.type = 'bandpass'; f2.Q.value = 6; g2.gain.value = 0.6; dry.gain.value = 0.12;
    lp.type = 'lowpass'; lp.frequency.value = bright; lp.Q.value = 0.5;
    const each = end / Math.max(1, vowels.length - 1);
    vowels.forEach((name, i) => {
      const [a, b] = VOWELS[name] || VOWELS.oo, at = t + i * each;
      if (i === 0) { f1.frequency.setValueAtTime(a, t); f2.frequency.setValueAtTime(b, t); } else { f1.frequency.linearRampToValueAtTime(a, at); f2.frequency.linearRampToValueAtTime(b, at); }
    });
    throat.connect(f1); throat.connect(f2); throat.connect(dry);
    f1.connect(lp); f2.connect(g2); g2.connect(lp); dry.connect(lp);
    lp.connect(env); env.connect(this.sfx);
    if (echo > 0) { const send = c.createGain(); send.gain.value = echo; env.connect(send); send.connect(this.iceEcho()); }
    for (const o of [lfo, ...oscs]) { o.start(t); o.stop(stop); }
  }

  /** A slow echo off the ice, shared by every far-off call (made once, as the booms' bus is). */
  iceEcho() {
    if (this.echoBus?.context === this.ctx) return this.echoBus;
    const c = this.ctx, delay = c.createDelay(1), back = c.createGain(), dark = c.createBiquadFilter();
    delay.delayTime.value = 0.42; back.gain.value = 0.38; dark.type = 'lowpass'; dark.frequency.value = 900;
    this.echoBus = c.createGain();
    this.echoBus.connect(delay); delay.connect(dark); dark.connect(back); back.connect(delay); dark.connect(this.sfx);
    return this.echoBus;
  }
}
