// The sounds of a festival night (Phase 28.5), mixed into SoundSystem (audio.js): the crowd on
// the quay (a cheer all round you, a round of applause) and the stalls' games (a ring thrown, on
// a post, missed; the cups changing places, the shell found, an empty cup; a lantern touched in the dash; a
// win). Made from the same noise, oscillators and instruments as the rest; no samples. Each takes
// opts.volume (0-1, by distance) and opts.delay in seconds. The ones with notes in them are written
// in D and moved by `shift` into the key of the cue that is on, and they are sounds, not
// phrases of the score, so they are heard with the music off. Nobody has listened to them yet.
//   fest-cheer    as the fireworks begin (the `cheer` in audio/fireworks.js is a crowd far off, across the water)
//   fest-clap     a round of applause, opts.dur seconds long (2.2)
//   ring-throw    a ring leaving your hand
//   ring-on       a ring on a post, rattling down it; opts.n (1-3): how many are on now, each a note higher
//   ring-miss     a ring on the boards
//   cups-slide    two cups changing places, in opts.dur seconds (0.45: shorter as they speed up)
//   cups-right    the cup lifted, and the shell under it
//   cups-wrong    the cup lifted, and nothing
//   dash-lantern  a lantern touched; opts.n (1-8): how many now, a step up the scale each
//   fest-win      a game won, any of the three

// The sounds this file plays, for the jukebox's buttons.
export const FESTIVAL_SOUNDS = ['fest-cheer', 'fest-clap', 'ring-throw', 'ring-on', 'ring-miss', 'cups-slide', 'cups-right', 'cups-wrong', 'dash-lantern', 'fest-win'];

// A ring's three posts (D, F#, A) and the dash's eight lanterns (up D's five-note scale to the A at the top), as midi notes.
const POSTS = [74, 78, 81], LANTERNS = [69, 71, 74, 76, 78, 81, 83, 86];
// What a crowd shouts, as the two formants of its vowel in Hz: hey, ah, oh.
const SHOUTS = [[520, 1850], [740, 1200], [480, 900]];

const rand = (a, b) => a + Math.random() * (b - a);
const nth = (list, n) => list[Math.max(0, Math.min(list.length - 1, Math.round(n ?? 1) - 1))];

export class FestivalSounds {
  /** Plays `name` if it is one of these and says so; audio.js asks here before the on-foot sounds. `shift`: semitones from D to the music's key. */
  playFestival(name, opts, t, shift = 0) {
    const v = Math.min(1, opts.volume ?? 1), up = shift > 2 ? shift - 12 : shift; // (down rather than far up: a note stays on its instrument)
    const note = (voice, midi, at, dur, vol) => this.voice(voice, midi + up, at, dur, vol * v, this.sfx);
    t += Math.max(0, opts.delay || 0);
    switch (name) {
      case 'fest-cheer': {
        // everybody at once: a roar that swells and falls, voices in it near enough to pick out, two
        // of them whistling through their fingers, and then they clap
        this.slowNoise(t, 3.2, { type: 'bandpass', freq: 900, sweep: 1250, q: 0.7, vol: 0.2 * v, attack: 0.4, fade: 0.9 });
        for (let i = 0; i < 11; i++) {
          const f = i % 3 ? rand(230, 390) : rand(130, 185); // (more of them high than low)
          this.shout(t + (i < 4 ? rand(0, 0.12) : rand(0.15, 1.4)), f, rand(0.6, 1.2), SHOUTS[i % 3], rand(0.09, 0.15) * v);
        }
        for (const at of [0.7, 1.5]) {
          const f = rand(1750, 2050);
          this.tone(f, t + at, 0.2, { type: 'sine', vol: 0.03 * v, attack: 0.03, glide: f * 1.45 });
          this.tone(f * 1.45, t + at + 0.17, 0.4, { type: 'sine', vol: 0.034 * v, attack: 0.03, glide: f * 0.95 });
        }
        this.applause(t + 0.7, 2.6, 0.2 * v);
        return true;
      }
      case 'fest-clap':
        this.applause(t, Math.max(0.5, opts.dur ?? 2.2), 0.3 * v);
        return true;
      case 'ring-throw': {
        // a flick, and the ring turning over and over as it goes: a whirr in five beats
        this.noise(t, 0.1, { type: 'bandpass', freq: 900, sweep: 2200, q: 1.2, vol: 0.3 * v, attack: 0.02 });
        for (let i = 0; i < 5; i++) this.noise(t + 0.06 + i * 0.075, 0.09, { type: 'bandpass', freq: 780 + i * 110, q: 2.4, vol: (0.42 - i * 0.06) * v, attack: 0.03 });
        return true;
      }
      case 'ring-on': {
        // it catches the post, then rattles down round it, quicker and quicker, and sits
        const m = nth(POSTS, opts.n);
        note('marimba', m, t, 0.3, 1.5);
        this.knock(t, 760, 0.2 * v);
        let at = t + 0.12, gap = 0.1;
        for (let i = 0; i < 8; i++) { this.knock(at, 620 + (i % 2) * 190 - i * 18, (0.13 - i * 0.009) * v); at += gap; gap *= 0.8; }
        note('marimba', m + 12 > 84 ? m : m + 12, at + 0.02, 0.4, 1.1);
        return true;
      }
      case 'ring-miss': {
        // down on the boards, two hops, and it rolls off and falls over
        let at = t, gap = 0.17;
        for (let i = 0; i < 3; i++) { this.knock(at, 330 - i * 30, (0.3 - i * 0.08) * v); at += gap; gap *= 0.68; }
        this.noise(at, 0.4, { type: 'bandpass', freq: 620, sweep: 380, q: 2, vol: 0.09 * v, attack: 0.08 });
        for (const k of [0.36, 0.42, 0.465]) this.knock(at + k, 270, 0.11 * v);
        return true;
      }
      case 'cups-slide': {
        // two cups over the board, one out and one back, and the click as they stop side by side
        const d = Math.max(0.12, opts.dur ?? 0.45);
        this.noise(t, d, { type: 'bandpass', freq: 850, sweep: 1500, q: 1.3, vol: 0.2 * v, attack: d * 0.4 });
        this.noise(t + d * 0.12, d * 0.9, { type: 'bandpass', freq: 1300, sweep: 720, q: 1.3, vol: 0.15 * v, attack: d * 0.45 });
        this.knock(t + d * 0.94, 540, 0.17 * v);
        this.knock(t + d * 0.94 + 0.018, 640, 0.1 * v);
        return true;
      }
      case 'cups-right': {
        // the cup comes up with a pop, the shell rocks on the board, and two bright notes
        this.tone(300, t, 0.11, { type: 'sine', vol: 0.2 * v, attack: 0.004, glide: 640 });
        for (const k of [0.11, 0.18, 0.235]) this.knock(t + k, 1500, 0.08 * v);
        note('celesta', 81, t + 0.13, 0.5, 1.6);
        note('celesta', 86, t + 0.25, 0.9, 1.8);
        return true;
      }
      case 'cups-wrong': {
        // the same pop, and the cup set down again, hollow, on nothing: a shrug, not a buzzer
        this.tone(300, t, 0.11, { type: 'sine', vol: 0.18 * v, attack: 0.004, glide: 520 });
        note('marimba', 57, t + 0.17, 0.3, 1.4);
        note('marimba', 54, t + 0.34, 0.4, 1.4);
        this.knock(t + 0.34, 300, 0.14 * v);
        return true;
      }
      case 'dash-lantern': {
        // your hand on the paper, the flame leaping up, and a bell a step higher than the last
        const m = nth(LANTERNS, opts.n);
        this.knock(t, 420, 0.1 * v);
        this.noise(t + 0.01, 0.3, { type: 'bandpass', freq: 500, sweep: 1500, q: 0.9, vol: 0.11 * v, attack: 0.07 });
        note('celesta', m, t + 0.03, 0.8, 1.9);
        note('celesta', m + 12, t + 0.05, 0.6, 0.7);
        return true;
      }
      case 'fest-win': {
        // the dance band sees it: a fiddle up the chord to a held top, bells on the last note, a thump and a few hands
        [69, 74, 78, 81].forEach((m, i) => note('fiddle', m, t + i * 0.1, 0.11, 2.2));
        note('fiddle', 86, t + 0.4, 0.75, 2.3);
        note('fiddle', 78, t + 0.4, 0.75, 1.4);
        [81, 86, 90].forEach((m, i) => note('celesta', m, t + 0.4 + i * 0.05, 1, 1.4));
        note('framedrum', null, t, 0, 1.3);
        note('framedrum', null, t + 0.4, 0, 1.7);
        this.applause(t + 0.45, 1.1, 0.12 * v);
        return true;
      }
      default: return false;
    }
  }

  /** Wood on wood, once: a short dull note at `f` Hz with a tick on the front of it. */
  knock(t, f, vol) {
    this.tone(f, t, 0.07, { type: 'triangle', vol, attack: 0.002, glide: f * 0.8 });
    this.noise(t, 0.025, { type: 'bandpass', freq: f * 3.2, q: 1.4, vol: vol * 0.8, attack: 0.001 });
  }

  /** Seven people clapping for about `dur` seconds, each at a pace of their own, thinning out over the last third. */
  applause(t, dur, vol) {
    for (let i = 0; i < 7; i++) {
      const pace = rand(0.19, 0.27), k = rand(0.55, 1), stop = dur * rand(0.66, 1);
      for (let at = rand(0, 0.25); at < stop; at += pace * rand(0.93, 1.07)) this.handClap(t + at, vol * k * Math.min(1, 0.35 + (stop - at) / (dur * 0.4)));
    }
  }

  /** One voice out of the crowd: up to its note and off the end of it, through the two formants of a vowel. */
  shout(t, f, dur, [a, b], vol) {
    const c = this.ctx, o = c.createOscillator(), env = c.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f * 0.86, t);
    o.frequency.exponentialRampToValueAtTime(f * 1.12, t + dur * 0.25);
    o.frequency.exponentialRampToValueAtTime(f * 0.9, t + dur);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vol, t + 0.07);
    env.gain.setValueAtTime(vol, t + dur * 0.45);
    env.gain.linearRampToValueAtTime(0, t + dur);
    for (const [freq, q, g] of [[a, 4, 1], [b, 6, 0.55]]) {
      const F = c.createBiquadFilter(), lvl = c.createGain();
      F.type = 'bandpass'; F.frequency.value = freq; F.Q.value = q; lvl.gain.value = g;
      o.connect(F); F.connect(lvl); lvl.connect(env);
    }
    env.connect(this.sfx);
    o.start(t); o.stop(t + dur + 0.05);
  }
}
