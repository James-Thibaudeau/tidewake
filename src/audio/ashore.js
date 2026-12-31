// On-foot sound, mixed into SoundSystem (audio.js): footsteps by surface, jump
// and land, the coin chime, the chest fanfare, what an island sounds like
// (birds, crickets, gulls, wind in the rocks, parrots, doves and tree frogs,
// lava bubbling and the mountain rumbling, wind and ice creaking in the cold),
// a volcano's steam vents, crumbling rock and the hiss of lava, a gust of
// wind on a cold island, a bump from a crab or a gull, a ladder's rungs, a vine's rustle, creak and whoosh, a boulder grinding along and coming to rest, and an
// avalanche (the cornice cracking, its roar behind you, a thump into a drift, the snow coming down on everything). Made from the same oscillators and noise as the rest;
// no samples. Nobody has listened to the avalanche's yet. (An island's music is the score's: music/island-themes.js.)

import { hz } from '../music/notation.js';

const PENTA = [0, 2, 4, 7, 9]; // major pentatonic degrees
const midi = hz;
const rand = (a, b) => a + Math.random() * (b - a);

// A footfall by surface (the tags in ashore/shapes.js). Each is a short burst
// of filtered noise, with a low knock where the ground is hard or hollow:
// [filter, Hz, Q, seconds, volume, knock Hz or 0]
const STEPS = {
  sand: ['lowpass', 850, 0.6, 0.12, 0.2, 0],
  grass: ['bandpass', 1700, 0.8, 0.075, 0.19, 0],
  leaf: ['bandpass', 3100, 1.3, 0.09, 0.16, 0],
  stone: ['highpass', 2300, 0.7, 0.035, 0.055, 135],
  paving: ['bandpass', 1500, 1.3, 0.04, 0.075, 165],   // dressed flags: a firmer click, and the toe after the heel (footfall)
  wood: ['bandpass', 900, 2.2, 0.04, 0.07, 195],
  water: ['bandpass', 1250, 0.7, 0.17, 0.2, 0],   // wading: a slosh
  snow: ['bandpass', 1050, 1.1, 0.13, 0.21, 0],   // a soft, squeaky crunch (footfall adds the squeak)
  ice: ['highpass', 3400, 0.8, 0.03, 0.05, 240],  // a hard tick, higher and thinner than stone
};

// What plays on an island, by biome and by day or night: [voice, shortest and
// longest wait in seconds]. A biome without an entry sounds like `temperate`;
// each new biome adds its own line here and a voice below if it needs one.
const AMBIENCE = {
  temperate: { day: [['songbird', 2.5, 7]], night: [['cricket', 0.9, 2.6]] },
  rocky: { day: [['farGull', 6, 15], ['whistle', 5, 12]], night: [['whistle', 4, 10]] },
  tropical: { day: [['parrot', 7, 16], ['dove', 4, 10], ['songbird', 5, 12]], night: [['treeFrog', 0.7, 2.2], ['cricket', 1.4, 3.5]] },
  volcanic: { day: [['blub', 1.2, 4], ['rumble', 9, 20], ['farGull', 10, 24]], night: [['blub', 1.2, 4], ['rumble', 8, 18], ['cricket', 2.5, 6]] },
  cold: { day: [['whistle', 5, 12], ['iceCreak', 7, 17], ['farGull', 12, 28]], night: [['whistle', 4, 10], ['iceCreak', 6, 14]] },
};
// Voices that carry on in the rain (the rest shelter from it).
const RAIN_PROOF = new Set(['whistle', 'treeFrog', 'blub', 'rumble', 'iceCreak']);

export class AshoreSounds {
  /** Called once from build(): the island ambience's own bus, spread left to right. */
  buildAshore() {
    const c = this.ctx;
    this.landBus = c.createGain(); this.landBus.gain.value = 0;
    this.landBus.connect(this.amb);
    this.landPans = [-0.65, 0, 0.65].map((v) => {
      const p = c.createStereoPanner ? c.createStereoPanner() : c.createGain();
      if (p.pan) p.pan.value = v;
      p.connect(this.landBus);
      return p;
    });
    this.landMix = 0;   // 0 at sea → 1 ashore, eased
    this.ambT = {};     // seconds until each ambience voice next sounds
  }

  /**
   * Each frame, from update(). `biome` is the island you are on (null at
   * sea), `rain` 0-1: birds and crickets shelter from it.
   */
  updateAshore(dt, t, biome, rain = 0) {
    this.landMix += ((biome ? 1 : 0) - this.landMix) * Math.min(1, dt * 1.5);
    this.landBus.gain.setTargetAtTime(this.landMix, t, 0.4);
    if (!biome || !this.soundOn) return;
    const A = AMBIENCE[biome] || AMBIENCE.temperate;
    for (const [voice, lo, hi] of this.night > 0.5 ? A.night : A.day) {
      const k = biome + voice;
      this.ambT[k] = (this.ambT[k] ?? rand(0.3, lo)) - dt;
      if (this.ambT[k] > 0) continue;
      this.ambT[k] = rand(lo, hi);
      if (RAIN_PROOF.has(voice) || Math.random() > rain * 1.6) this[voice](t + 0.02, this.landPans[(Math.random() * 3) | 0]);
    }
  }

  // ------------------------------------------------------- ambience voices
  /** A small bird: a few quick notes that slide, now and then a trill. */
  songbird(t, dest) {
    const trill = Math.random() < 0.25, n = trill ? 6 : 2 + ((Math.random() * 3) | 0);
    const f0 = rand(2900, 4600), gap = trill ? 0.06 : rand(0.1, 0.17), vol = rand(0.03, 0.05);
    for (let i = 0; i < n; i++) {
      const f = f0 * (trill ? 1 : rand(0.85, 1.2));
      this.tone(f, t + i * gap, trill ? 0.05 : rand(0.07, 0.12), { type: 'sine', vol, attack: 0.012, glide: f * rand(0.75, 1.3), dest });
    }
  }

  /** A cricket: a short run of dry, high pulses. */
  cricket(t, dest) {
    const f = rand(4000, 4600), n = 3 + ((Math.random() * 3) | 0);
    for (let i = 0; i < n; i++) {
      this.tone(f, t + i * 0.055, 0.035, { type: 'sine', vol: 0.02, attack: 0.004, dest });
      this.tone(f * 2, t + i * 0.055, 0.03, { type: 'sine', vol: 0.006, attack: 0.004, dest });
    }
  }

  /** A gull some way off: the take-off cry (audio.js 'gull'), softer and lower. */
  farGull(t, dest) {
    const n = 1 + ((Math.random() * 3) | 0), f = rand(980, 1180);
    for (let i = 0; i < n; i++) {
      const dur = rand(0.22, 0.36);
      this.tone(f, t + i * 0.36, dur, { type: 'triangle', vol: 0.05, attack: 0.03, glide: f * 0.6, dest });
    }
  }

  /** Wind finding a gap in the rocks: a thin note that swells and dies away. */
  whistle(t, dest) {
    const c = this.ctx, dur = rand(2.2, 3.6), f0 = rand(620, 1050);
    const s = c.createBufferSource(); s.buffer = this.white; s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 9;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.linearRampToValueAtTime(f0 * rand(1.08, 1.3), t + dur * 0.45);
    f.frequency.linearRampToValueAtTime(f0 * 0.92, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(rand(0.1, 0.2), t + dur * 0.45);
    g.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(f); f.connect(g); g.connect(dest);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }

  /** Lava in the moat: one or two thick bubbles that swell and pop. */
  blub(t, dest) {
    const n = Math.random() < 0.35 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const at = t + i * rand(0.12, 0.3), f = rand(95, 150);
      this.tone(f, at, rand(0.12, 0.2), { type: 'sine', vol: rand(0.05, 0.08), attack: 0.03, glide: f * rand(1.8, 2.4), dest });
      this.tone(f * 3.1, at + 0.1, 0.05, { type: 'sine', vol: 0.012, attack: 0.004, dest });
    }
  }

  /** The mountain, deep down: a low rumble that swells and settles. */
  rumble(t, dest) {
    const c = this.ctx, dur = rand(2.5, 4.5);
    const s = c.createBufferSource(); s.buffer = this.brown; s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = rand(90, 140);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(rand(0.04, 0.06), t + dur * 0.4);
    g.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(f); f.connect(g); g.connect(dest);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }

  /** Ice somewhere, taking the strain: a low groan that bends, then a tick or two as it gives. */
  iceCreak(t, dest) {
    const f = rand(150, 230), dur = rand(0.5, 0.9);
    this.tone(f, t, dur, { type: 'triangle', vol: rand(0.022, 0.032), attack: 0.12, glide: f * rand(0.72, 0.85), dest });
    this.tone(f * 2.02, t + 0.04, dur * 0.8, { type: 'sine', vol: 0.008, attack: 0.1, glide: f * 1.6, dest });
    const n = 1 + ((Math.random() * 2) | 0);
    for (let i = 0; i < n; i++) this.tone(rand(1900, 2600), t + dur * rand(0.7, 0.95) + i * rand(0.07, 0.16), 0.03, { type: 'sine', vol: 0.02, attack: 0.002, dest });
  }

  /** A parrot somewhere in the palms: one or two harsh squawks that rise and drop. */
  parrot(t, dest) {
    const n = 1 + ((Math.random() * 2) | 0), f0 = rand(1300, 1700);
    for (let i = 0; i < n; i++) {
      const at = t + i * rand(0.22, 0.32), dur = rand(0.14, 0.22), f = f0 * rand(0.92, 1.08);
      this.tone(f, at, dur, { type: 'sawtooth', vol: 0.022, attack: 0.008, glide: f * rand(1.25, 1.45), dest });
      this.tone(f * 1.5, at, dur * 0.8, { type: 'square', vol: 0.008, attack: 0.008, glide: f * 0.9, dest });
    }
  }

  /** A dove: a soft, low coo-COO-coo. */
  dove(t, dest) {
    const f = rand(380, 460);
    [[0, 0.22, 0.9, 0.03], [0.3, 0.38, 1.06, 0.045], [0.75, 0.3, 0.94, 0.032]].forEach(([at, dur, k, vol]) => {
      this.tone(f * k, t + at, dur, { type: 'sine', vol, attack: 0.05, glide: f * k * 0.9, dest });
    });
  }

  /** A tree frog after dark: a quick two-note "ko-kee", now and then answered. */
  treeFrog(t, dest) {
    const f = rand(1050, 1350), n = Math.random() < 0.3 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const at = t + i * rand(0.45, 0.7);
      this.tone(f, at, 0.06, { type: 'sine', vol: 0.035, attack: 0.005, glide: f * 1.1, dest });
      this.tone(f * 1.55, at + 0.09, 0.11, { type: 'sine', vol: 0.04, attack: 0.005, glide: f * 1.75, dest });
    }
  }

  // ------------------------------------------------------------- one-shots
  /** One footfall on `surface`, at volume k (about 1 walking, more at a run). */
  footfall(t, surface, k) {
    const [type, freq, q, dur, vol, knock] = STEPS[surface] || STEPS.grass;
    const tune = rand(0.86, 1.16);
    this.noise(t, dur, { type, freq: freq * tune, q, vol: vol * k, attack: 0.004, sweep: type === 'lowpass' ? freq * 0.5 : surface === 'snow' ? freq * 0.6 : null });
    if (knock) this.tone(knock * tune, t, 0.07, { type: 'sine', vol: 0.08 * k, attack: 0.003, glide: knock * 0.6 });
    // on paving the toe comes down a moment after the heel, a light scuff
    if (surface === 'paving') this.noise(t + 0.06, 0.03, { type: 'highpass', freq: 2800 * tune, q: 0.7, vol: 0.035 * k, attack: 0.004 });
    // snow squeaks as it packs under the boot
    if (surface === 'snow') this.noise(t + 0.03, 0.07, { type: 'bandpass', freq: 2500 * tune, q: 5, vol: 0.05 * k, attack: 0.02 });
  }

  /**
   * The on-foot one-shots. Returns false for a name it doesn't know. `shift`
   * moves the musical ones (written in D) into the key of the cue playing.
   */
  playAshore(name, opts, t, shift = 0) {
    const v = Math.min(1.5, opts.volume ?? 1), midi = (n) => hz(n + shift);
    switch (name) {
      case 'step':
        this.footfall(t, opts.surface, v);
        return true;
      case 'jump':
        // a small push off the ground and the air going by
        this.tone(240, t, 0.11, { type: 'sine', vol: 0.08 * v, attack: 0.008, glide: 430 });
        this.noise(t, 0.16, { type: 'bandpass', freq: 600, sweep: 1700, q: 1.1, vol: 0.1 * v, attack: 0.03 });
        return true;
      case 'land':
        // both feet, and a thump that grows with the fall (volume 0-1)
        this.footfall(t, opts.surface, 1.1 + v * 0.5);
        this.footfall(t + 0.03, opts.surface, 0.8 + v * 0.4);
        if (v > 0.25) this.tone(105, t, 0.2, { type: 'sine', vol: 0.22 * (v - 0.2), attack: 0.004, glide: 48 });
        return true;
      case 'chime': {
        // a coin: a small bell that climbs the scale while you keep collecting (opts.n: coins in a row)
        const n = Math.min(opts.n || 0, 9), f = midi(84 + PENTA[n % 5] + 12 * Math.floor(n / 5));
        this.tone(f, t, 0.5, { type: 'sine', vol: 0.06 });
        this.tone(f * 2.76, t, 0.22, { type: 'sine', vol: 0.018 });
        this.tone(f * 2, t + 0.05, 0.3, { type: 'triangle', vol: 0.02 });
        return true;
      }
      case 'pick': {
        // a flower for the book (flower-play.js): the stalk snaps, a rustle, and two soft bells up the scale
        this.noise(t, 0.03, { type: 'highpass', freq: 3400, vol: 0.06 * v, attack: 0.002 });
        this.noise(t + 0.01, 0.2, { type: 'bandpass', freq: 1600, q: 1.4, vol: 0.05 * v, attack: 0.02 });
        [74, 81].forEach((n, i) => {
          this.tone(midi(n), t + 0.12 + i * 0.16, 0.9, { type: 'sine', vol: 0.05 });
          this.tone(midi(n + 12), t + 0.12 + i * 0.16, 0.4, { type: 'triangle', vol: 0.012 });
        });
        return true;
      }
      case 'fanfare': {
        // a chest: three rising notes and a chord that rings on, with a glitter over it
        [62, 66, 69].forEach((n, i) => {
          this.tone(midi(n), t + i * 0.13, 0.3, { type: 'triangle', vol: 0.07 });
          this.tone(midi(n), t + i * 0.13, 0.26, { type: 'square', vol: 0.014 });
        });
        for (const n of [62, 66, 69, 74]) this.tone(midi(n), t + 0.42, 1.7, { type: 'triangle', vol: 0.034, attack: 0.015 });
        this.tone(midi(50), t + 0.42, 1.8, { type: 'sine', vol: 0.06, attack: 0.02 });
        for (let i = 0; i < 7; i++) this.tone(midi(86 + PENTA[(i * 2) % 5]), t + 0.55 + i * 0.07, 0.35, { type: 'sine', vol: 0.02 });
        return true;
      }
      case 'vent':
        // a steam vent firing: a hard puff, then a roar of steam that rises and thins out
        this.noise(t, 0.12, { type: 'lowpass', freq: 500, vol: 0.2 * v, attack: 0.004, buf: this.brown });
        this.noise(t, 1.3, { type: 'bandpass', freq: 900, sweep: 3600, q: 0.6, vol: 0.2 * v, attack: 0.03 });
        this.noise(t + 0.05, 1.0, { type: 'highpass', freq: 3200, vol: 0.08 * v, attack: 0.05 });
        this.tone(70, t, 0.3, { type: 'sine', vol: 0.12 * v, glide: 110 });
        return true;
      case 'crumble':
        // rock giving way: a crack and a dry grinding (fall: the slab going, with a heavier crunch)
        this.noise(t, 0.08, { type: 'highpass', freq: 2600, vol: 0.28 * v, attack: 0.002 });
        this.noise(t + 0.02, opts.fall ? 0.7 : 0.35, { type: 'bandpass', freq: 700, sweep: 260, q: 0.9, vol: 0.22 * v, attack: 0.01 });
        if (opts.fall) {
          this.tone(85, t, 0.35, { type: 'sine', vol: 0.18 * v, glide: 45 });
          for (let i = 0; i < 4; i++) this.noise(t + 0.15 + i * rand(0.06, 0.12), 0.06, { type: 'bandpass', freq: rand(1200, 2400), q: 1.5, vol: 0.1 * v, attack: 0.002 });
        }
        return true;
      case 'gust':
        // a gust of wind: it gathers for a second, blows for two and dies away
        // (as long as ASHORE.gust's warning and blow): three swells, one into the next
        for (const [at, k] of [[0, 0.55], [0.8, 1], [1.7, 0.8]]) this.noise(t + at, 1.9, { type: 'bandpass', freq: 420 + at * 180, sweep: 950, q: 0.8, vol: 0.145 * v * k, attack: 0.8 });
        this.noise(t + 0.9, 2.3, { type: 'highpass', freq: 2600, vol: 0.034 * v, attack: 0.6 });
        this.noise(t + 0.3, 3.0, { type: 'lowpass', freq: 240, vol: 0.085 * v, attack: 0.9, buf: this.brown });
        return true;
      case 'pinch':
        // a crab's bump: its claws clack twice, and a soft thump as you are knocked back
        for (const at of [0, 0.09]) {
          this.noise(t + at, 0.03, { type: 'highpass', freq: 3000, vol: 0.1 * v, attack: 0.002 });
          this.tone(1500, t + at, 0.04, { type: 'square', vol: 0.016 * v, attack: 0.002, glide: 900 });
        }
        this.tone(150, t + 0.01, 0.16, { type: 'sine', vol: 0.13 * v, attack: 0.004, glide: 70 });
        return true;
      case 'swoop':
        // a gull's bump: the rush of its wings going by, and a soft thump
        this.noise(t, 0.4, { type: 'bandpass', freq: 1400, sweep: 500, q: 0.9, vol: 0.16 * v, attack: 0.05 });
        this.tone(170, t + 0.02, 0.16, { type: 'sine', vol: 0.2 * v, attack: 0.004, glide: 80 });
        this.tone(1100, t + 0.12, 0.2, { type: 'triangle', vol: 0.05 * v, attack: 0.02, glide: 760 });
        return true;
      case 'rung':
        // a hand on a rung: wood creaks, iron clinks (kind: 'wood' | 'rope' | 'iron')
        if (opts.kind === 'iron') {
          this.tone(rand(1900, 2300), t, 0.1, { type: 'triangle', vol: 0.028 * v, attack: 0.002 });
          this.tone(rand(3200, 3700), t, 0.06, { type: 'sine', vol: 0.014 * v, attack: 0.002 });
          this.noise(t, 0.02, { type: 'highpass', freq: 4200, vol: 0.03 * v, attack: 0.002 });
        } else {
          this.tone(rand(170, 215), t, 0.08, { type: 'triangle', vol: 0.045 * v, attack: 0.006, glide: rand(250, 320) });
          this.noise(t, 0.05, { type: 'bandpass', freq: rand(650, 1000), q: 3, vol: 0.07 * v, attack: 0.004 });
        }
        return true;
      case 'ladderSlide':
        // hands and boots down a ladder's rails: a hiss (ashore.js keeps them coming while you slide)
        this.noise(t, 0.3, { type: 'bandpass', freq: rand(2100, 2700), q: 0.8, vol: 0.06 * v, attack: 0.06 });
        return true;
      case 'vineCatch':
        // hands closing on a vine: a rustle of leaves
        this.noise(t, 0.16, { type: 'highpass', freq: rand(2600, 3400), vol: 0.07 * v, attack: 0.01 });
        this.noise(t + 0.05, 0.12, { type: 'bandpass', freq: rand(1200, 1700), q: 1.5, vol: 0.05 * v, attack: 0.02 });
        return true;
      case 'vineCreak':
        // the vine taking your weight at the end of a swing
        this.tone(rand(120, 150), t, 0.22, { type: 'sawtooth', vol: 0.022 * v, attack: 0.03, glide: rand(170, 210) });
        this.noise(t, 0.12, { type: 'bandpass', freq: rand(500, 800), q: 4, vol: 0.035 * v, attack: 0.02 });
        return true;
      case 'vineWhoosh':
        // through the bottom of the swing: the air going by
        this.noise(t, 0.42, { type: 'bandpass', freq: 500, sweep: 1300, q: 0.7, vol: 0.085 * v, attack: 0.16 });
        return true;
      case 'boulderRoll':
        // a boulder grinding along its groove (ashore.js keeps them coming while you push); ice scrapes
        if (opts.kind === 'ice') { this.noise(t, 0.3, { type: 'bandpass', freq: rand(3000, 3800), q: 1.2, vol: 0.05 * v, attack: 0.05 }); return true; }
        this.noise(t, 0.32, { type: 'lowpass', freq: rand(240, 330), vol: 0.2 * v, attack: 0.05, buf: this.brown });
        this.noise(t + rand(0, 0.12), 0.07, { type: 'bandpass', freq: rand(700, 1300), q: 2.5, vol: 0.05 * v, attack: 0.005 });
        return true;
      case 'boulderSeat':
        // it comes to rest where it is needed: a thud you feel
        this.tone(74, t, 0.3, { type: 'sine', vol: 0.3 * v, attack: 0.004, glide: 40 });
        this.noise(t, 0.16, { type: 'lowpass', freq: 420, vol: 0.2 * v, attack: 0.003, buf: this.brown });
        return true;
      case 'boulderSplash':
        // …or goes into the water
        this.noise(t, 0.7, { type: 'bandpass', freq: 900, sweep: 320, q: 0.7, vol: 0.26 * v, attack: 0.01 });
        this.noise(t + 0.08, 0.9, { type: 'highpass', freq: 3200, vol: 0.07 * v, attack: 0.08 });
        this.tone(96, t, 0.25, { type: 'sine', vol: 0.16 * v, attack: 0.005, glide: 52 });
        return true;
      case 'swimIn':
        // into a waterfall, and out over its lip (swim.js): a splash, and the water closing round you
        this.noise(t, 0.4, { type: 'bandpass', freq: 1300, sweep: 520, q: 0.6, vol: 0.2 * v, attack: 0.008 });
        this.noise(t + 0.05, 0.5, { type: 'highpass', freq: 3400, vol: 0.05 * v, attack: 0.05 });
        return true;
      case 'swimStroke':
        // an arm going in and pulling: a slap and a swash
        this.noise(t, 0.09, { type: 'bandpass', freq: rand(1500, 2000), q: 0.9, vol: 0.09 * v, attack: 0.004 });
        this.noise(t + 0.06, 0.34, { type: 'bandpass', freq: rand(620, 820), sweep: 360, q: 0.8, vol: 0.1 * v, attack: 0.07 });
        return true;
      case 'swimLeap':
        // a leap: the water torn open upwards
        this.noise(t, 0.32, { type: 'bandpass', freq: 700, sweep: 2400, q: 0.7, vol: 0.18 * v, attack: 0.03 });
        this.tone(190, t, 0.2, { type: 'sine', vol: 0.07 * v, attack: 0.01, glide: 330 });
        return true;
      case 'swimSurge':
        // white water going over you: a heavy tumble
        this.noise(t, 0.6, { type: 'lowpass', freq: 900, sweep: 260, vol: 0.24 * v, attack: 0.01, buf: this.brown });
        this.noise(t, 0.45, { type: 'bandpass', freq: 1700, sweep: 700, q: 0.5, vol: 0.13 * v, attack: 0.01 });
        return true;
      case 'fallThrough':
        // through the water in front of a cave (inland-art.js): it drums on you for a moment
        for (let k = 0; k < 4; k++) this.noise(t + k * 0.055, 0.1, { type: 'bandpass', freq: rand(1400, 2600), q: 1.1, vol: 0.08 * v, attack: 0.004 });
        this.noise(t, 0.45, { type: 'bandpass', freq: 1100, sweep: 600, q: 0.6, vol: 0.12 * v, attack: 0.02 });
        return true;
      case 'fallRush':
        // a waterfall near by (inland-art.js keeps these coming, each running into the next)
        this.noise(t, 2, { type: 'bandpass', freq: rand(820, 980), q: 0.5, vol: 0.045 * v, attack: 0.8 });
        this.noise(t, 1.9, { type: 'lowpass', freq: 380, vol: 0.05 * v, attack: 0.8, buf: this.brown });
        return true;
      case 'boulderHiss':
        // …or into lava: a long hiss as it settles
        this.noise(t, 1.6, { type: 'highpass', freq: 2200, sweep: 5600, vol: 0.13 * v, attack: 0.02 });
        this.noise(t, 0.6, { type: 'lowpass', freq: 520, vol: 0.14 * v, attack: 0.01, buf: this.brown });
        this.tone(82, t, 0.3, { type: 'sine', vol: 0.14 * v, attack: 0.005, glide: 48 });
        return true;
      case 'snowCrack':
        // a cornice letting go (run-play.js, as an avalanche starts): a crack running along the rim, three snaps each
        // lower than the last; the slab dropping with a deep whumpf; and the roar gathering under it
        for (const [at, f, k] of [[0, 3400, 1], [0.11, 2700, 0.8], [0.2, 2100, 0.65]]) {
          this.noise(t + at, 0.06, { type: 'highpass', freq: f, vol: 0.14 * v * k, attack: 0.001 });
          this.tone(f * 0.34, t + at, 0.09, { type: 'triangle', vol: 0.06 * v * k, attack: 0.001, glide: f * 0.16 });
        }
        this.tone(92, t + 0.3, 0.6, { type: 'sine', vol: 0.22 * v, attack: 0.01, glide: 38 });
        this.noise(t + 0.3, 0.5, { type: 'lowpass', freq: 500, vol: 0.1 * v, attack: 0.01, buf: this.brown });
        this.noise(t + 0.4, 2.6, { type: 'lowpass', freq: 160, sweep: 420, vol: 0.1 * v, attack: 1.6, buf: this.brown });
        return true;
      case 'snowRoar':
        // an avalanche behind you (run-play.js keeps them coming, each into the next, louder the nearer it is):
        // a deep roar, the rush of the snow over it, and powder hissing past once it is close
        this.noise(t, 0.55, { type: 'lowpass', freq: rand(150, 210), vol: 0.14 * v, attack: 0.16, buf: this.brown });
        this.noise(t, 0.5, { type: 'bandpass', freq: rand(520, 760), q: 0.6, vol: 0.04 * v, attack: 0.18 });
        if (v > 0.8) this.noise(t + rand(0, 0.1), 0.4, { type: 'highpass', freq: rand(2400, 3200), vol: 0.03 * (v - 0.6), attack: 0.15 });
        return true;
      case 'snowThump':
        // into a drift or off a block of ice at speed, or a drift going under the snow: a soft thump and a puff
        this.tone(120, t, 0.18, { type: 'sine', vol: 0.2 * v, attack: 0.004, glide: 55 });
        this.noise(t, 0.22, { type: 'bandpass', freq: 900, sweep: 500, q: 0.8, vol: 0.2 * v, attack: 0.008 });
        this.noise(t + 0.03, 0.3, { type: 'highpass', freq: 2600, vol: 0.05 * v, attack: 0.04 });
        return true;
      case 'snowBury':
        // the snow coming down on top of you, or heaping up against the horns: a heavy whumpf, muffled, and the hiss
        // of it settling (settle: the cloud of powder that rolls on over and takes its time)
        this.tone(70, t, 0.5, { type: 'sine', vol: 0.3 * v, attack: 0.006, glide: 34 });
        this.noise(t, 0.9, { type: 'lowpass', freq: 700, sweep: 160, vol: 0.3 * v, attack: 0.02, buf: this.brown });
        this.noise(t + 0.05, 1.8, { type: 'highpass', freq: 3000, sweep: 5200, vol: 0.05 * v, attack: 0.25 });
        if (opts.settle) this.slowNoise(t + 0.2, 3.4, { type: 'bandpass', freq: 2200, sweep: 900, q: 0.5, vol: 0.07 * v, attack: 0.5, fade: 0.9 });
        return true;
      case 'sizzle':
        // falling into the lava: a hiss and a puff of steam
        this.noise(t, 0.9, { type: 'highpass', freq: 2400, sweep: 5200, vol: 0.14 * v, attack: 0.01 });
        this.noise(t, 0.5, { type: 'lowpass', freq: 600, vol: 0.1 * v, attack: 0.01, buf: this.brown });
        return true;
      default:
        return false;
    }
  }
}
