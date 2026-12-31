// The score, as data: the tunes and what plays them. Kept apart from the
// player (music/score.js, audio/music.js) the way story-text.js keeps the
// writing apart. Pure: no audio, no DOM. The notation is in music/notation.js.
//
// Nobody has heard a note of this until it has been played in jukebox.html:
// a session can measure a cue but not listen to it.
//
// The islands' themes and cues (a biome's, a landmark's, the sea's colour
// near one) are in music/island-themes.js and are merged in below.
import { ISLAND_THEMES, ISLAND_CUES, SEA_COLOURS } from './island-themes.js';

// The lowest and highest note each instrument is written for (the voices
// themselves are in audio/instruments.js). `node tools/check.mjs music` holds
// every note of every cue inside these.
export const RANGES = {
  guitar: ['D2', 'B5'], // the low string dropped to D
  harp: ['C2', 'G6'],
  ukulele: ['G3', 'A5'],
  celesta: ['C4', 'C7'],
  musicbox: ['C5', 'C8'],
  marimba: ['C2', 'C6'],
  steeldrum: ['C3', 'C6'],
  squeezebox: ['F2', 'D6'],
  flute: ['C4', 'C7'],
  whistle: ['D5', 'D7'],
  fiddle: ['G3', 'E6'],
  horn: ['F2', 'F5'],
  strings: ['C2', 'C5'],
};

// The letters a rhythm pattern is written in.
export const DRUMS = { d: 'framedrum', b: 'bodhran', s: 'shaker', c: 'clap' };

// A theme: its key, how a bar divides (`steps` to the bar, `beats` of them
// felt), and its phrases. A phrase is some bars of chords with a tune over
// them; a cue plays phrases in an order of its own.
export const THEMES = {
  // The Tidewake theme: grandfather's tune. The rest of the score borrows
  // from it. Sixteen bars: a, a again with a different ending, a middle
  // that climbs, and a home again.
  tidewake: {
    key: 'D major', steps: 8, beats: 4,
    phrases: {
      a: {
        chords: 'D | G | Bm | A',
        tune: 'D5 - - E5 F#5 - A5 - | G5 - F#5 E5 D5 - B4 - | B4 - D5 - F#5 - E5 D5 | E5 - - - - - A4 -',
      },
      a2: {
        chords: 'D | G | Em A | D',
        tune: 'D5 - - E5 F#5 - A5 - | B5 - A5 G5 F#5 - D5 - | E5 - G5 F#5 E5 - C#5 - | D5 - - - - - . .',
      },
      b: {
        chords: 'G | D | Em | A',
        tune: 'B4 - D5 - G5 - - F#5 | F#5 - E5 D5 A4 - - - | G4 - B4 - E5 - - D5 | C#5 - E5 - A5 - - -',
      },
      a3: {
        chords: 'D | G | A | D',
        tune: 'D5 - - E5 F#5 - A5 - | B5 - A5 G5 F#5 - E5 - | F#5 - E5 - C#5 - E5 - | D5 - - - - - - -',
      },
    },
  },

  // The open sea: a journey into the unknown. E Dorian, the minor with a
  // bright fourth chord, which is where sea songs live: bold, not sad. The
  // tune leaps up a fifth and a fourth and then drives on repeated notes; its
  // third phrase climbs to the top of the fiddle before it comes home.
  farwater: {
    key: 'E dorian', steps: 8, beats: 4,
    phrases: {
      out: {
        chords: 'Em | D | G | A',
        tune: 'E4 - B4 E5 - E5 D5 E5 | F#5 - D5 A4 - A4 D5 F#5 | G5 - D5 B4 - B4 D5 G5 | A5 - G5 E5 C#5 - E5 -',
      },
      back: {
        chords: 'Em | G | D A | Em',
        tune: 'E4 - B4 E5 - E5 F#5 G5 | B5 - A5 G5 - D5 G5 B5 | A5 - F#5 D5 E5 - C#5 A4 | E5 - - B4 E5 - - -',
      },
      crest: {
        chords: 'G | A | Bm | A',
        tune: 'G5 - B5 - D6 - B5 G5 | A5 - C#6 - A5 - E5 A5 | B5 - D6 - F#5 - B5 D6 | C#6 - A5 - E5 - A5 -',
      },
    },
  },

  // The far sea, past the edge of the chart: the same horizon as the open sea's, and nobody has
  // been there. A Mixolydian, the major with the flat seventh that sea shanties lean on: it strides
  // up the chord, drops to the bright G and comes up again. The third phrase climbs a step a bar to
  // the top, and the last comes home by way of grandfather's tune. Its notes are home waters' own.
  beyond: {
    key: 'A mixolydian', steps: 8, beats: 4,
    phrases: {
      sail: {
        chords: 'A | G | D | A',
        tune: 'A4 - C#5 E5 - A5 - E5 | G5 - F#5 D5 B4 - D5 - | F#5 - E5 D5 F#5 - A5 - | E5 - - C#5 E5 - - -',
      },
      yonder: {
        chords: 'A | G | Bm | G A',
        tune: 'A4 - C#5 E5 - A5 - B5 | B5 - A5 G5 D5 - G5 - | F#5 - D5 B4 D5 - F#5 - | G5 - B5 - A5 - - -',
      },
      lift: {
        chords: 'D | Em | G | A',
        tune: 'A5 - F#5 A5 D6 - A5 - | B5 - G5 E5 G5 - B5 - | D6 - B5 G5 B5 - D6 - | C#6 - A5 - E5 - A5 -',
      },
      landfall: {
        chords: 'D | G | A | A',
        tune: 'D5 - - E5 F#5 - A5 - | B5 - A5 G5 B5 - D6 - | C#6 - A5 E5 G5 - E5 - | A5 - - E5 A5 - - -',
      },
    },
  },

  // The storm: a reel in a hurry. The tune runs, falls back on its first
  // note and runs again; the middle climbs a step at a time, like the seas.
  tempest: {
    key: 'B minor', steps: 8, beats: 4,
    phrases: {
      gale: {
        chords: 'Bm | G | A | Bm',
        tune: 'B4 - F#5 - E5 D5 C#5 D5 | B4 - G5 - F#5 E5 D5 E5 | C#5 - A5 - G5 F#5 E5 C#5 | D5 - B4 - B4 - - -',
      },
      surge: {
        chords: 'G | A | Bm | F#m',
        tune: 'D5 - G5 - B5 - A5 G5 | E5 - A5 - C#6 - B5 A5 | F#5 - B5 - D6 - C#6 B5 | A5 - F#5 - C#5 - F#5 -',
      },
    },
  },

  // Rough water: heavy and rolling, in six. Each zone plays it in a key and
  // on instruments of its own.
  rollers: {
    key: 'E minor', steps: 6, beats: 2,
    phrases: {
      heave: {
        chords: 'Em | D | C | D',
        tune: 'E5 - - G5 - A5 | F#5 - - D5 - A4 | G5 - - E5 - C5 | D5 - - F#5 - A5',
      },
      haul: {
        chords: 'Em | G | D | Em',
        tune: 'B5 - - A5 - G5 | D5 - - G5 - B5 | A5 - - F#5 - D5 | E5 - - - - -',
      },
    },
  },

  // Fog: still and uncertain. D Lydian, whose first four notes are all a
  // whole tone apart, so nothing in it settles. Few notes, far between.
  mist: {
    key: 'D lydian', steps: 8, beats: 4,
    phrases: {
      drift: {
        chords: 'D | E | D | E',
        tune: 'A5 - - - . . G#5 - | F#5 - - - - - . . | . . D5 - - - E5 - | G#5 - - - - - - -',
      },
      listen: {
        chords: 'D | Bm | E | D',
        tune: '. . F#5 - - - E5 - | D5 - - - - - . . | . . G#5 - - - B5 - | A5 - - - - - - -',
      },
    },
  },

  // Sable's theme: a rakish jig in A Dorian, the minor with the bright major
  // fourth chord, so it swaggers instead of sulking. A long note and a quick
  // three, a climb to a cheeky D major, then a high turn that shows off.
  // No C or F# chords: the tow plays it in A Mixolydian (major), where those
  // would turn diminished.
  sable: {
    key: 'A dorian', steps: 6, beats: 2,
    phrases: {
      dare: {
        chords: 'Am | G | Am | D',
        tune: 'E5 - A5 A5 G5 A5 | B5 - G5 D5 - G5 | E5 - A5 A5 B5 C6 | D6 - A5 F#5 - D5',
      },
      grin: {
        chords: 'Am | G | Em D | Am',
        tune: 'E5 - A5 A5 G5 A5 | B5 - G5 D5 E5 G5 | B5 A5 G5 F#5 - D5 | A5 - E5 A4 - -',
      },
      flourish: {
        chords: 'D | G | D | Em',
        tune: 'F#5 - A5 D6 - A5 | B5 - G5 D6 - B5 | A5 - F#5 D5 E5 F#5 | G5 - E5 B4 C5 D5',
      },
      // a race won: up to the top and held
      won: {
        chords: 'G | Am',
        tune: 'D5 G5 B5 D6 - B5 | E6 - - - - -',
      },
      // a race lost: down to the bottom, with a shrug
      lost: {
        chords: 'D | Am',
        tune: 'A5 - F#5 D5 - B4 | G4 - B4 A4 - -',
      },
    },
  },
};

// A cue: a theme as it is played somewhere.
//
//   key      the key it is played in, if not the theme's own. In another mode
//            on the same note, every note and chord takes that mode's step
//            (A Dorian to A Mixolydian: C becomes C#, Am becomes A)
//   calm     true: at night it slows, loses its drums and gains a celesta
//   plain    true: no colours for rain or night (a storm, the fog)
//   quiet    true: meant to be faint, so not held to the others' loudness
//   urgent   true: it can't wait (a storm): it comes after a short hold and by
//            the quick way between keys
//   form     the phrases of one full statement, in order
//   pick     instead of the whole form, how many of its phrases a statement
//            plays, chosen afresh each time (fragments)
//   rest     seconds of bed only between statements, shortest and longest
//   drift    the chords the bed wanders through while the tune rests
//   gain     the whole cue's level, set by measuring (jukebox.measure())
//   layers   bed, bass, melody, counter and rhythm, and where a cue wants
//            them `drums` (a second rhythm) and `descant` (a second
//            instrument on the tune). Each plays from the intensity in `from`
//            upwards (0 = always), on `voice`, at `vol`. The bed holds each
//            bar's chord with its root in octave `oct`; a layer with a
//            `pattern` plays it, in chord tones or in drum letters; a layer
//            without one plays the phrase's tune, moved by `shift` semitones.
export const CUES = {
  // Home waters: warm and bright, the main theme in full, at a walking pace
  // with the guitar rolling along under it.
  home: {
    theme: 'tidewake', tempo: 100, gain: 0.85, calm: true,
    form: ['a', 'a2', 'b', 'a3'], rest: [20, 50],
    drift: 'D | D | G | D',
    layers: {
      bed: { voice: 'strings', vol: 0.3, oct: 3 },
      bass: { voice: 'guitar', vol: 0.75, from: 1, oct: 2, pattern: '1 - - 5 8 - 5 -' },
      melody: { voice: 'flute', vol: 1, from: 1 },
      counter: { voice: 'guitar', vol: 0.5, from: 1, oct: 3, pattern: '1 5 8 5 3 5 8 5' },
      rhythm: { vol: 0.35, from: 2, pattern: 'd . s . . s s .' },
    },
  },

  // The coastal sea: lighter than home and with more air in it, two phrases
  // of the main theme at a time on the harp.
  coastal: {
    theme: 'tidewake', tempo: 90, gain: 1.05, calm: true,
    form: ['a', 'a2', 'b', 'a3'], pick: 2, rest: [25, 60],
    drift: 'D | G | D | Bm',
    layers: {
      bed: { voice: 'squeezebox', vol: 0.34, oct: 3 },
      bass: { voice: 'harp', vol: 0.8, from: 1, oct: 2, pattern: '1 - - - 5 - - -' },
      melody: { voice: 'harp', vol: 1.5, from: 1 },
      counter: { voice: 'harp', vol: 0.6, from: 1, oct: 3, pattern: '. 5 8 - 3 5 8 -' },
      rhythm: { vol: 0.3, from: 2, pattern: '. . s . . . s s' },
    },
  },

  // The open sea: a journey into the unknown. The fiddle's tune at a run
  // over a driving guitar and a rolling harp; a hand drum counts three, three
  // and two from the start, more drums join at speed, and at full sail a tin
  // whistle takes the tune up an octave.
  open: {
    theme: 'farwater', tempo: 108, gain: 1,
    form: ['out', 'back', 'crest', 'back'], rest: [20, 45],
    drift: 'Em | Em | D | Em',
    layers: {
      bed: { voice: 'strings', vol: 0.36, oct: 2 },
      bass: { voice: 'guitar', vol: 0.7, from: 1, oct: 2, pattern: '1 - 1 - 5 - 1 -' },
      melody: { voice: 'fiddle', vol: 1, from: 1 },
      counter: { voice: 'harp', vol: 0.45, from: 1, oct: 3, pattern: '1 5 8 5 3 5 8 5' },
      rhythm: { vol: 0.3, from: 1, pattern: 'b . . b . . b .' },
      drums: { vol: 0.32, from: 2, pattern: 'd . s . . s . s' },
      descant: { voice: 'whistle', vol: 0.45, from: 3, shift: 12 },
    },
  },

  // The far sea (24.8): a brass call over warm strings. The horn has the tune, low and
  // broad, over a guitar that strides and a harp that rolls; under way a
  // fiddle takes the tune up an octave over it, and at full sail a second drum joins the first.
  far: {
    theme: 'beyond', tempo: 112, gain: 1,
    form: ['sail', 'yonder', 'lift', 'landfall'], rest: [18, 40],
    drift: 'A | G | D | A',
    layers: {
      bed: { voice: 'strings', vol: 0.4, oct: 3 },
      bass: { voice: 'guitar', vol: 0.75, from: 1, oct: 2, pattern: '1 - - 1 5 - 8 -' },
      melody: { voice: 'horn', vol: 1, from: 1, shift: -12 },
      counter: { voice: 'harp', vol: 0.45, from: 1, oct: 3, pattern: '1 5 8 5 3 8 5 8' },
      rhythm: { vol: 0.32, from: 1, pattern: 'd . . d . . d .' },
      descant: { voice: 'fiddle', vol: 0.6, from: 2 },
      drums: { vol: 0.3, from: 3, pattern: 'b . s b . s b s' },
    },
  },

  // The title screen: the main theme in full, with everything on it.
  title: {
    theme: 'tidewake', tempo: 96, gain: 0.9, plain: true,
    form: ['a', 'a2', 'b', 'a3'], rest: [6, 14],
    drift: 'D | G | D | A',
    layers: {
      bed: { voice: 'strings', vol: 0.3, oct: 3 },
      bass: { voice: 'guitar', vol: 0.7, from: 1, oct: 2, pattern: '1 - - 5 8 - 5 -' },
      melody: { voice: 'flute', vol: 1, from: 1 },
      counter: { voice: 'harp', vol: 0.5, from: 1, oct: 3, pattern: '1 5 8 5 3 5 8 5' },
      descant: { voice: 'celesta', vol: 0.4, from: 2, shift: 12 },
      rhythm: { vol: 0.3, from: 2, pattern: '. . s . . s s .' },
    },
  },

  // In port: the main theme taken easily on the squeezebox, as someone on
  // the quay might play it.
  harbour: {
    theme: 'tidewake', tempo: 80, gain: 1, calm: true,
    form: ['a', 'a2', 'b', 'a3'], rest: [12, 30],
    drift: 'D | G | D | A',
    layers: {
      bed: { voice: 'strings', vol: 0.24, oct: 3 },
      bass: { voice: 'guitar', vol: 0.7, from: 1, oct: 2, pattern: '1 - - - 5 - - -' },
      melody: { voice: 'squeezebox', vol: 1.5, from: 1 },
      counter: { voice: 'guitar', vol: 0.45, from: 1, oct: 3, pattern: '. 5 8 5 . 5 8 5' },
    },
  },

  // Port Haven: the same, but on the guitar. Home.
  haven: {
    theme: 'tidewake', tempo: 80, gain: 1.3, calm: true,
    form: ['a', 'a2', 'b', 'a3'], rest: [12, 30],
    drift: 'D | G | D | A',
    layers: {
      bed: { voice: 'strings', vol: 0.24, oct: 3 },
      bass: { voice: 'guitar', vol: 0.7, from: 1, oct: 2, pattern: '1 - - - 5 - - -' },
      melody: { voice: 'guitar', vol: 1.5, from: 1 },
      counter: { voice: 'harp', vol: 0.45, from: 1, oct: 3, pattern: '. 5 8 5 . 5 8 5' },
    },
  },

  // Ashore in a port (Phase 22.6): the same tune at a walk, for the same hands. The bass steps up
  // the chord a note a beat, a ukulele chops between the steps, a hand drum and a shaker keep it
  // moving, and the strings are up under it. Near the top of a town's way up a fiddle joins the
  // squeezebox. In D like the port's own cue, so stepping ashore changes it on the next bar.
  'harbour-walk': {
    theme: 'tidewake', tempo: 106, gain: 0.95, calm: true,
    form: ['a', 'a2', 'b', 'a3'], rest: [8, 18],
    drift: 'D | G | D | A',
    layers: {
      bed: { voice: 'strings', vol: 0.34, oct: 3 },
      bass: { voice: 'guitar', vol: 0.75, from: 1, oct: 2, pattern: '1 - 3 - 5 - 8 -' },
      melody: { voice: 'squeezebox', vol: 1.4, from: 1 },
      counter: { voice: 'ukulele', vol: 0.4, from: 1, oct: 4, pattern: '. 1 . 3 . 5 . 3' },
      rhythm: { vol: 0.34, from: 2, pattern: 'd . . s d . s s' },
      descant: { voice: 'fiddle', vol: 0.6, from: 3 },
    },
  },

  // Port Haven on foot: the guitar has the tune, as at its pier, and at the top of the clock tower
  // the flute from home waters comes in over it.
  'haven-walk': {
    theme: 'tidewake', tempo: 106, gain: 1.02, calm: true,
    form: ['a', 'a2', 'b', 'a3'], rest: [8, 18],
    drift: 'D | G | D | A',
    layers: {
      bed: { voice: 'strings', vol: 0.34, oct: 3 },
      bass: { voice: 'guitar', vol: 0.7, from: 1, oct: 2, pattern: '1 - 3 - 5 - 8 -' },
      melody: { voice: 'guitar', vol: 1.5, from: 1 },
      counter: { voice: 'ukulele', vol: 0.4, from: 1, oct: 4, pattern: '. 1 . 3 . 5 . 3' },
      rhythm: { vol: 0.3, from: 2, pattern: 'd . . s d . s s' },
      descant: { voice: 'flute', vol: 0.55, from: 3 },
    },
  },

  // A storm: driving and dark, and a thrill. The squeezebox has the tune,
  // the guitar hammers the root, and the drums never stop.
  storm: {
    theme: 'tempest', tempo: 126, gain: 0.8, plain: true, urgent: true,
    form: ['gale', 'gale', 'surge', 'gale'], rest: [8, 20],
    drift: 'Bm | Bm | G | A',
    layers: {
      bed: { voice: 'strings', vol: 0.4, oct: 2 },
      bass: { voice: 'guitar', vol: 0.8, from: 0, oct: 2, pattern: '1 1 . 1 1 . 1 5' },
      rhythm: { vol: 0.4, from: 0, pattern: 'd . . d . . d .' },
      melody: { voice: 'squeezebox', vol: 1.6, from: 1, shift: -12 },
      counter: { voice: 'squeezebox', vol: 0.9, from: 1, oct: 3, pattern: '. . 5 . . . 5 .' },
      drums: { vol: 0.36, from: 2, pattern: '. b s b . b s b' },
      descant: { voice: 'fiddle', vol: 0.7, from: 3 },
    },
  },

  // Fog: no pulse. A bowed drone, a celesta a long way off, and a bell.
  fog: {
    theme: 'mist', tempo: 60, gain: 1.4, plain: true,
    form: ['drift', 'listen'], pick: 1, rest: [10, 25],
    drift: 'D | D | E | D',
    layers: {
      bed: { voice: 'strings', vol: 0.7, oct: 2 },
      melody: { voice: 'celesta', vol: 1, from: 1 },
      counter: { voice: 'musicbox', vol: 0.5, from: 1, oct: 5, pattern: '. . . . . . 5 -' },
    },
  },

  // The Frostspire Reach: glassy and cold. Bells over low strings.
  reach: {
    theme: 'rollers', key: 'B minor', tempo: 58, gain: 1,
    form: ['heave', 'haul'], rest: [10, 25],
    drift: 'Em | Em | C | D',
    layers: {
      bed: { voice: 'strings', vol: 0.4, oct: 2 },
      bass: { voice: 'harp', vol: 0.8, from: 0, oct: 2, pattern: '1 - - 5 - -' },
      melody: { voice: 'celesta', vol: 1.2, from: 1 },
      counter: { voice: 'harp', vol: 0.45, from: 1, oct: 3, pattern: '. 5 8 . 5 3' },
      descant: { voice: 'musicbox', vol: 0.5, from: 2, shift: 12 },
      rhythm: { vol: 0.35, from: 2, pattern: 'd . . b . .' },
    },
  },

  // The Cinder Rip: hot and low. Marimbas and hand drums.
  rip: {
    theme: 'rollers', key: 'C minor', tempo: 66, gain: 0.9,
    form: ['heave', 'haul'], rest: [10, 25],
    drift: 'Em | Em | C | D',
    layers: {
      bed: { voice: 'strings', vol: 0.36, oct: 2 },
      bass: { voice: 'marimba', vol: 0.9, from: 0, oct: 2, pattern: '1 - 1 5 - 1' },
      melody: { voice: 'marimba', vol: 1.2, from: 1, shift: -12 },
      counter: { voice: 'marimba', vol: 0.5, from: 1, oct: 3, pattern: '. 5 8 . 5 8' },
      rhythm: { vol: 0.4, from: 1, pattern: 'd . b d b .' },
      drums: { vol: 0.3, from: 2, pattern: '. s s . s s' },
    },
  },

  // The Outer Swell: wide and slow, a long way from anywhere. A fiddle over the deep.
  swell: {
    theme: 'rollers', key: 'D minor', tempo: 50, gain: 1,
    form: ['heave', 'haul'], rest: [10, 25],
    drift: 'Em | Em | C | D',
    layers: {
      bed: { voice: 'strings', vol: 0.42, oct: 2 },
      bass: { voice: 'harp', vol: 0.8, from: 0, oct: 2, pattern: '1 - - 5 - -' },
      melody: { voice: 'fiddle', vol: 1, from: 1 },
      counter: { voice: 'harp', vol: 0.45, from: 1, oct: 3, pattern: '1 5 8 5 3 5' },
      rhythm: { vol: 0.3, from: 3, pattern: 'd . . . . .' },
    },
  },

  // The ghost ship: the score falls silent, and somewhere out there a music
  // box plays grandfather's tune, slightly out of tune with itself.
  ghost: {
    theme: 'tidewake', tempo: 66, gain: 0.5, plain: true, quiet: true,
    form: ['a', 'a2', 'b', 'a3'], pick: 1, rest: [8, 20],
    drift: 'D | D | D | D',
    layers: {
      melody: { voice: 'musicbox', vol: 1, from: 0, shift: 12.3 },
      descant: { voice: 'musicbox', vol: 0.6, from: 0, shift: 11.8 },
    },
  },
};

// The runs (ashore/run.js). The boulder's: the main theme at a gallop, its tune in the
// strings over drums that never let up, a fiddle joining them once you are
// off and a tin whistle on top when the boulder is on your heels. Fast and
// bright, never frantic. `eager`: it starts on its tune, and never rests.
Object.assign(CUES, {
  run: {
    theme: 'tidewake', tempo: 136, gain: 0.9, plain: true, urgent: true, eager: true,
    form: ['a', 'a2', 'b', 'a3'], rest: [0, 0],
    drift: 'D | G | A | D',
    layers: {
      bed: { voice: 'strings', vol: 0.3, oct: 3 },
      bass: { voice: 'guitar', vol: 0.8, from: 0, oct: 2, pattern: '1 - 1 5 8 - 5 1' },
      melody: { voice: 'strings', vol: 1.1, from: 1, shift: -12 },
      counter: { voice: 'fiddle', vol: 0.5, from: 2 },
      rhythm: { vol: 0.36, from: 0, pattern: 'b . s b . s b s' },
      drums: { vol: 0.34, from: 1, pattern: 'd . . d . . d .' },
      descant: { voice: 'whistle', vol: 0.4, from: 3, shift: 12 },
    },
  },
  // The avalanche on Frostspire (a run that names its cue: `run.cue`): Frostspire's tune at a
  // dash, in the key the cold islands' cue is in, so it comes in over the climb's with no break.
  // A toboggan ride with a reason to hurry: sleigh bells and drums all through, a fiddle on the
  // tune in its warm octave with a celesta over it as written, and a tin whistle skirling on top
  // when the snow is on your heels. Sixteen bars is about one slide. Never doom.
  avalanche: {
    theme: 'spire', tempo: 148, gain: 0.8, plain: true, urgent: true, eager: true,
    form: ['foot', 'rise', 'peak', 'rise'], rest: [0, 0],
    drift: 'Bm | G | D | A',
    layers: {
      bed: { voice: 'strings', vol: 0.3, oct: 3 },
      bass: { voice: 'guitar', vol: 0.8, from: 0, oct: 2, pattern: '1 - 1 5 8 - 5 8' },
      rhythm: { vol: 0.3, from: 0, pattern: 's s s s s s s s' },
      drums: { vol: 0.34, from: 0, pattern: 'd . b b d . b .' },
      melody: { voice: 'fiddle', vol: 1.1, from: 1, shift: -12 },
      counter: { voice: 'celesta', vol: 0.5, from: 2 },
      descant: { voice: 'whistle', vol: 0.36, from: 3, oct: 5, pattern: '8 5 8 . 5 8 5 .' },
    },
  },
});

// The Yeti on his plateau (Phase 20): a scamper round a big, cross, tangled
// fellow. B minor, the cold islands' key, so it comes in over the climb's cue
// with no bar of bed between. Quick staccato steps with rests between them,
// tiptoeing up the chord; a scurry that runs and pounces back down; and his
// stomp, low and heavy, that scurries off up again. Funny, never scary.
// `free` is the freed sting's (STINGS below), not in the cue's form.
THEMES.yeti = {
  key: 'B minor', steps: 8, beats: 4,
  phrases: {
    tiptoe: {
      chords: 'Bm | A | G | F#m',
      tune: 'B4 . D5 . F#5 . D5 F#5 | A5 . E5 . C#5 . E5 A5 | B5 . G5 . D5 . G5 B5 | A5 . F#5 . C#5 - . .',
    },
    scurry: {
      chords: 'Bm | G | A | Bm',
      tune: 'F#5 E5 D5 E5 F#5 . B5 . | G5 F#5 E5 F#5 G5 . B5 . | A5 G5 F#5 G5 A5 . C#6 . | D6 . B5 . F#5 . B4 .',
    },
    stomp: {
      chords: 'G | D | Em | A',
      tune: 'G4 - . G4 - . B4 D5 | F#4 - . F#4 - . A4 D5 | E4 - . E4 - . G4 B4 | C#5 . E5 . A5 . C#6 .',
    },
    // freed: up the bright chord of the key and held at the top
    free: {
      chords: 'D | D',
      tune: 'D5 F#5 A5 D6 . A5 D6 F#6 | A6 - - - - - . .',
    },
  },
};

// The fight: the scamper over his oom-pah on the horn, a layer more as the knots come
// off (1 with six or five left, 2 with four or three, 3 with the last two: his three
// tempers, YETI.stages). A fiddle has the tune, warm, with a shaker; then a celesta
// doubles it and a harp and bodhrán join; at the end a tin whistle takes it up an
// octave over a frame drum. `eager`: it starts on its tune and never rests.
CUES.yeti = {
  theme: 'yeti', tempo: 132, gain: 1.1, plain: true, urgent: true, eager: true,
  form: ['tiptoe', 'scurry', 'stomp', 'scurry'], rest: [0, 0],
  drift: 'Bm | G | A | Bm',
  layers: {
    bed: { voice: 'strings', vol: 0.28, oct: 3 },
    bass: { voice: 'horn', vol: 0.55, from: 1, oct: 3, pattern: '1 . 0 . 1 . 0 .' },
    melody: { voice: 'fiddle', vol: 1, from: 1 },
    rhythm: { vol: 0.26, from: 1, pattern: 's . s s . s s .' },
    sparkle: { voice: 'celesta', vol: 0.45, from: 2 },
    counter: { voice: 'harp', vol: 0.42, from: 2, oct: 3, pattern: '. 5 8 5 . 5 8 5' },
    drums: { vol: 0.3, from: 2, pattern: 'b . . b . . b .' },
    descant: { voice: 'whistle', vol: 0.36, from: 3, shift: 12 },
    stamp: { vol: 0.3, from: 3, pattern: 'd . . . d . . .' },
  },
};

// Under the keel (Phase 23): the sea floor in a copper helmet. G Lydian, the
// bright scale with a raised fourth: the same notes as home waters' D major, so
// the one-shots sit in it, but resting on G it sounds like somewhere you have
// never been. Calm and wide-eyed, not sleepy: the tune climbs through the
// raised fourth to the top and comes down in long steps, over a harp that
// never stops rippling.
THEMES.fathom = {
  key: 'G lydian', steps: 8, beats: 4,
  phrases: {
    sink: {
      chords: 'G | A | G | D',
      tune: 'D5 - G5 - A5 - C#6 - | B5 - A5 E5 - - A5 - | B5 - G5 - D5 - G5 B5 | A5 - - F#5 D5 - - -',
    },
    sway: {
      chords: 'Em | G | A | D',
      tune: 'E5 - G5 B5 - G5 E5 - | D5 - G5 B5 - D6 - B5 | C#6 - A5 - E5 - A5 C#6 | D6 - - A5 F#5 - - -',
    },
    glimmer: {
      chords: 'Bm | G | A | A',
      tune: 'F#5 - B5 - D6 - B5 F#5 | G5 - B5 - D6 - E6 D6 | C#6 - E6 - C#6 - A5 E5 | A5 - C#6 - E6 - - -',
    },
    settle: {
      chords: 'G | D | A | G',
      tune: 'B5 - - D6 B5 - G5 - | A5 - - F#5 D5 - F#5 - | E5 - A5 - C#6 - B5 A5 | G5 - - - D5 - G5 -',
    },
  },
};

// A dive: a layer more the deeper you are (MUSIC.depthLevels). In the shallows a
// flute has the tune over the rippling harp and a marimba, round as bubbles; deeper,
// warm strings take the tune up under it, two octaves down, with a soft hand drum;
// in the deep a horn calls long and low, a celesta glints and a frame drum beats
// slowly. `eager`: a dive is a minute or two, so it starts on its tune and never rests.
CUES.under = {
  theme: 'fathom', tempo: 96, gain: 0.78, plain: true, urgent: true, eager: true,
  form: ['sink', 'sway', 'glimmer', 'settle'], rest: [0, 0],
  drift: 'G | A | G | D',
  layers: {
    bed: { voice: 'strings', vol: 0.3, oct: 3 },
    bass: { voice: 'marimba', vol: 0.7, from: 1, oct: 2, pattern: '1 - - 5 8 - 5 -' },
    melody: { voice: 'flute', vol: 1, from: 1 },
    counter: { voice: 'harp', vol: 0.5, from: 1, oct: 3, pattern: '1 5 8 5 3 5 8 5' },
    descant: { voice: 'strings', vol: 0.6, from: 2, shift: -24 },
    rhythm: { vol: 0.26, from: 2, pattern: 'b . s . b . s s' },
    deep: { voice: 'horn', vol: 0.5, from: 3, oct: 3, pattern: '1 - - - - - 5 -' },
    sparkle: { voice: 'celesta', vol: 0.4, from: 3, oct: 5, pattern: '. . 8 . . 5 . 3' },
    drums: { vol: 0.3, from: 3, pattern: 'd . . . d . . .' },
  },
};

// Festival nights (Phase 28.5): the dance on the quay, one tune for every town. A reel in D
// major, the key of a port's own tune, so it comes in as you step ashore with no bar
// between. The first part runs up the chord, leans on the top of it and tumbles back; the
// second climbs the same figure a step a bar to the top; the third swings through B
// minor on long notes, three and three and two; and the last time round it is
// grandfather's tune, at a dance. The parts end on three stamps.
THEMES.quayside = {
  key: 'D major', steps: 8, beats: 4,
  phrases: {
    reel: {
      chords: 'D | G | D | A',
      tune: 'A4 D5 F#5 A5 - F#5 D5 F#5 | G5 - B5 G5 D5 G5 B5 A5 | F#5 - A5 F#5 D5 E5 F#5 D5 | E5 - C#5 E5 A4 - - -',
    },
    reel2: {
      chords: 'D | G | D A | D',
      tune: 'A4 D5 F#5 A5 - F#5 D5 F#5 | G5 - B5 G5 D5 G5 B5 A5 | F#5 A5 F#5 D5 E5 D5 C#5 E5 | D5 - A4 - D5 - . .',
    },
    climb: {
      chords: 'D | G | A | D',
      tune: 'F#5 - A5 F#5 D5 F#5 A5 - | G5 - B5 G5 D5 G5 B5 - | A5 - C#6 A5 E5 A5 C#6 - | D6 - A5 F#5 D5 - A4 -',
    },
    climb2: {
      chords: 'D | G | A | D',
      tune: 'F#5 - A5 F#5 D5 F#5 A5 - | G5 - B5 G5 D5 G5 B5 - | A5 B5 A5 G5 F#5 E5 C#5 E5 | D5 - A4 - D5 - . .',
    },
    swing: {
      chords: 'Bm | G | D | A',
      tune: 'B4 - - D5 F#5 - - D5 | G5 - - F#5 D5 - B4 - | A4 - - D5 F#5 - - A5 | E5 - - F#5 E5 - C#5 -',
    },
    swing2: {
      chords: 'Bm | G | Em | A',
      tune: 'B4 - - D5 F#5 - - B5 | B5 - - G5 D5 - G5 - | G5 - - F#5 E5 - G5 - | A5 - - B5 C#6 - E5 -',
    },
    // his tune (`tidewake`, its last phrase), quick
    home: {
      chords: 'D | G | A | D',
      tune: 'D5 D5 D5 E5 F#5 - A5 F#5 | B5 - A5 G5 F#5 - E5 G5 | F#5 - E5 - C#5 - E5 C#5 | D5 - A4 - D5 - . .',
    },
  },
};

// A town's festival, on foot: more of it the nearer you are to the dance, and only the first
// level by day (festivalLevel in music-cues.js). By day, or streets away, a squeezebox by itself
// over warm strings and a guitar; nearer, a fiddle takes the tune with it, with a hand drum and a
// ukulele chopping between the beats; at the ring a whistle goes over the top, a second
// drum comes in and everybody claps on two and four. The dancers never stop, so it is `eager` and
// never rests: the form is long (48 bars, 80 seconds) so that it wears well. `plain`: rain
// doesn't stop a festival, and the night's colour would take its drums away. The fiddle and
// the clapping are layers that Low keeps. 144 beats a minute: a step a beat for whoever dances.
CUES.festival = {
  theme: 'quayside', tempo: 144, gain: 0.84, plain: true, urgent: true, eager: true,
  form: ['reel', 'reel2', 'reel', 'reel2', 'climb', 'climb2', 'climb', 'climb2', 'swing', 'swing2', 'reel', 'home'], rest: [0, 0],
  drift: 'D | G | D | A',
  layers: {
    bed: { voice: 'strings', vol: 0.4, oct: 3 },
    bass: { voice: 'guitar', vol: 0.7, from: 1, oct: 2, pattern: '1 - 5 - 8 - 5 -' },
    melody: { voice: 'squeezebox', vol: 1.35, from: 1 },
    fiddle: { voice: 'fiddle', vol: 1.05, from: 2 },
    counter: { voice: 'ukulele', vol: 0.42, from: 2, oct: 4, pattern: '. 3 . 5 . 3 . 5' },
    rhythm: { vol: 0.42, from: 2, pattern: 'd . . d . . d .' },
    drums: { vol: 0.3, from: 3, pattern: 'b s b s b s b b' },
    claps: { vol: 0.8, from: 3, pattern: '. . c . . . c .' },
    descant: { voice: 'whistle', vol: 0.32, from: 3, shift: 12 },
  },
};

// Sable's theme. The director plays it from the moment the Redwing turns
// up (the horn sting comes first, before the sails are in sight) until
// Sable sails off: an encounter, a race, the tow and the kraken. Races are
// `plain`: in the rain they keep their drums.
Object.assign(CUES, {
  // Sable coming to meet you: the jig at an easy swagger.
  sable: {
    theme: 'sable', tempo: 96, gain: 1,
    form: ['dare', 'grin', 'flourish', 'grin'], rest: [8, 20],
    drift: 'Am | G | Am | D',
    layers: {
      bed: { voice: 'strings', vol: 0.3, oct: 3 },
      bass: { voice: 'guitar', vol: 0.75, from: 1, oct: 2, pattern: '1 - 5 8 - 5' },
      melody: { voice: 'fiddle', vol: 1, from: 1 },
      counter: { voice: 'harp', vol: 0.45, from: 1, oct: 3, pattern: '. 3 5 . 3 5' },
      rhythm: { vol: 0.32, from: 2, pattern: 'b . s b . s' },
      descant: { voice: 'whistle', vol: 0.4, from: 3, shift: 12 },
    },
  },

  // A race: the full jig at tempo, with drums. The director turns it up to
  // everything while you're ahead or neck and neck, and down one while Sable leads.
  'sable-race': {
    theme: 'sable', tempo: 116, gain: 0.9, plain: true, urgent: true,
    form: ['dare', 'grin', 'flourish', 'grin'], rest: [3, 8],
    drift: 'Am | Am | G | D',
    layers: {
      bed: { voice: 'strings', vol: 0.32, oct: 3 },
      bass: { voice: 'guitar', vol: 0.8, from: 0, oct: 2, pattern: '1 - 5 8 - 5' },
      melody: { voice: 'fiddle', vol: 1, from: 1 },
      counter: { voice: 'harp', vol: 0.45, from: 1, oct: 3, pattern: '8 3 5 8 3 5' },
      rhythm: { vol: 0.34, from: 1, pattern: 'b . s b s s' },
      drums: { vol: 0.32, from: 2, pattern: 'd . . d . .' },
      descant: { voice: 'whistle', vol: 0.42, from: 3, shift: 12 },
    },
  },

  // The fog run: nothing to see, so only the bass line and a heartbeat.
  'sable-fog': {
    theme: 'sable', tempo: 84, gain: 1.4, plain: true, urgent: true,
    form: ['dare', 'grin', 'flourish', 'grin'], rest: [3, 8],
    drift: 'Am | Am | G | D',
    layers: {
      bed: { voice: 'strings', vol: 0.4, oct: 2 },
      bass: { voice: 'guitar', vol: 0.9, from: 1, oct: 2, pattern: '1 - 5 8 - 5' },
      rhythm: { vol: 0.4, from: 0, pattern: 'd d . . . .' },
    },
  },

  // The foot race ashore: quick and light, a tin whistle over a ukulele.
  'sable-pacer': {
    theme: 'sable', tempo: 120, gain: 1, plain: true, urgent: true,
    form: ['dare', 'grin', 'flourish', 'grin'], rest: [3, 8],
    drift: 'Am | G | Am | D',
    layers: {
      bed: { voice: 'strings', vol: 0.22, oct: 3 },
      bass: { voice: 'guitar', vol: 0.6, from: 0, oct: 2, pattern: '1 . . 5 . .' },
      melody: { voice: 'whistle', vol: 1, from: 1, shift: 12 },
      counter: { voice: 'ukulele', vol: 0.55, from: 1, oct: 4, pattern: '. 1 3 . 1 3' },
      rhythm: { vol: 0.3, from: 2, pattern: 's . s s . s' },
    },
  },

  // The tow: Sable's jig slowed to an air and turned major. Tired and kind.
  'sable-tow': {
    theme: 'sable', key: 'A mixolydian', tempo: 44, gain: 1.3, calm: true,
    form: ['dare', 'grin', 'flourish', 'grin'], rest: [15, 35],
    drift: 'Am | G | Am | D',
    layers: {
      bed: { voice: 'strings', vol: 0.34, oct: 3 },
      bass: { voice: 'harp', vol: 0.8, from: 1, oct: 2, pattern: '1 - - 5 - -' },
      melody: { voice: 'fiddle', vol: 0.95, from: 1 },
      counter: { voice: 'guitar', vol: 0.45, from: 2, oct: 3, pattern: '. 5 8 . 5 3' },
    },
  },

  // The kraken: Sable's theme down in the deep, huge and slow, under the
  // storm's drums and the squeezebox's stabs.
  'sable-kraken': {
    theme: 'sable', tempo: 42, gain: 1.15, plain: true, urgent: true,
    form: ['dare', 'grin', 'flourish', 'grin'], rest: [6, 14],
    drift: 'Am | Am | G | Am',
    layers: {
      bed: { voice: 'strings', vol: 0.4, oct: 2 },
      bass: { voice: 'guitar', vol: 0.85, from: 0, oct: 2, pattern: '1 1 . 1 1 .' },
      rhythm: { vol: 0.42, from: 0, pattern: 'd . . d . b' },
      melody: { voice: 'strings', vol: 1.6, from: 1, shift: -24 },
      descant: { voice: 'guitar', vol: 0.6, from: 1, shift: -12 },
      counter: { voice: 'squeezebox', vol: 0.8, from: 2, oct: 3, pattern: '. . 5 . . 5' },
      drums: { vol: 0.34, from: 2, pattern: '. b s . b s' },
    },
  },
});

// The mountain behind Saltmarsh (Phase 13): the call and the run on the storm's reel,
// urgent, a layer more each trip; Sable's jig over the same drums while the Redwing is
// near; and on the beach afterwards a warm, unhurried telling of the reel in the major.
Object.assign(CUES, {
  eruption: {
    theme: 'tempest', tempo: 118, gain: 0.8, plain: true, urgent: true,
    form: ['gale', 'surge', 'gale', 'surge'], rest: [4, 10],
    drift: 'Bm | G | A | Bm',
    layers: {
      bed: { voice: 'strings', vol: 0.42, oct: 2 },
      bass: { voice: 'guitar', vol: 0.8, from: 0, oct: 2, pattern: '1 . 1 1 . 1 5 .' },
      rhythm: { vol: 0.38, from: 0, pattern: 'd . . d . . d .' },
      melody: { voice: 'squeezebox', vol: 1.5, from: 1, shift: -12 },
      counter: { voice: 'fiddle', vol: 0.6, from: 2, oct: 4, pattern: '. 5 . 3 . 5 . 8' },
      drums: { vol: 0.36, from: 2, pattern: '. b s b . b s b' },
      descant: { voice: 'horn', vol: 0.6, from: 3, shift: -12 },
    },
  },
  'eruption-sable': {
    theme: 'sable', tempo: 112, gain: 0.9, plain: true, urgent: true,
    form: ['dare', 'grin', 'flourish', 'grin'], rest: [3, 8],
    drift: 'Am | Am | G | Am',
    layers: {
      bed: { voice: 'strings', vol: 0.36, oct: 2 },
      bass: { voice: 'guitar', vol: 0.8, from: 0, oct: 2, pattern: '1 1 . 1 1 .' },
      rhythm: { vol: 0.38, from: 0, pattern: 'd . . d . .' },
      melody: { voice: 'fiddle', vol: 1, from: 1 },
      counter: { voice: 'squeezebox', vol: 0.6, from: 2, oct: 3, pattern: '. . 5 . . 5' },
      drums: { vol: 0.34, from: 2, pattern: '. b s . b s' },
      descant: { voice: 'whistle', vol: 0.4, from: 3, shift: 12 },
    },
  },
  'eruption-beach': {
    theme: 'tempest', key: 'B major', tempo: 72, gain: 1.2, calm: true,
    form: ['gale', 'surge', 'gale'], rest: [10, 24],
    drift: 'B | G#m | E | F#',
    layers: {
      bed: { voice: 'strings', vol: 0.36, oct: 3 },
      bass: { voice: 'harp', vol: 0.75, from: 1, oct: 2, pattern: '1 - 5 - 8 - 5 -' },
      melody: { voice: 'fiddle', vol: 0.9, from: 1 },
      counter: { voice: 'guitar', vol: 0.4, from: 2, oct: 3, pattern: '. 3 5 . . 3 5 .' },
    },
  },
});

// Rough water in a storm: the zone's cue, quicker, over the storm's drums.
for (const zone of ['reach', 'rip', 'swell']) {
  const Z = CUES[zone];
  CUES[zone + '-storm'] = {
    ...Z, tempo: Math.round(Z.tempo * 1.2), plain: true, urgent: true,
    layers: { ...Z.layers, rhythm: { vol: 0.42, from: 0, pattern: 'd . b d . b' }, drums: { vol: 0.34, from: 0, pattern: '. s s . s s' } },
  };
}

// The islands: a theme for each biome and landmark, and their cues.
Object.assign(THEMES, ISLAND_THEMES);
Object.assign(CUES, ISLAND_CUES);

// The far sea by the russet isles (and in Rowanmouth's water): the same tune, turned to autumn. The fiddle has it from the
// start, a ukulele chops where the harp rolled, and a flute joins it under way.
CUES['far-russet'] = {
  ...CUES.far, gain: 1,
  layers: {
    ...CUES.far.layers,
    melody: { voice: 'fiddle', vol: 1, from: 1 },
    counter: { voice: 'ukulele', vol: 0.5, from: 1, oct: 4, pattern: '. 1 3 5 . 5 3 1' },
    descant: { voice: 'flute', vol: 0.5, from: 2 },
  },
};

// The sea's colour near an island of a biome: `coastal-cold`, `open-tropical`.
// The band's cue with some layers changed, so the tune and the key are the same.
for (const [biome, bands] of Object.entries(SEA_COLOURS)) {
  for (const [band, X] of Object.entries(bands)) {
    const layers = { ...CUES[band].layers };
    for (const [id, L] of Object.entries(X.layers)) layers[id] = { ...layers[id], ...L };
    CUES[`${band}-${biome}`] = { ...CUES[band], gain: X.gain, layers };
  }
}

// A phrase played once over whatever cue is on, in its key. Either `steps`
// of the key's scale above its tonic in octave `oct` (7 = the octave), each
// held `each` seconds; or a `phrase` of a `theme` (its first `bars`, or all),
// at `tempo`, moved by `shift` semitones and into the key that shares the
// playing cue's notes, as the one-shots are.
export const STINGS = {
  // a whale breaching: long and low
  whale: { voice: 'strings', oct: 2, steps: [0, 4, 5, 4, 0], each: 1.7, vol: 1.6 },
  // Sable's horn, faint on the wind, before the crimson sails are in sight
  'sable-horn': { voice: 'horn', theme: 'sable', phrase: 'dare', bars: 2, tempo: 88, shift: -12, vol: 0.7 },
  // a race won, or lost
  'sable-won': { voice: 'fiddle', theme: 'sable', phrase: 'won', tempo: 116, shift: 0, vol: 1.1 },
  'sable-lost': { voice: 'fiddle', theme: 'sable', phrase: 'lost', tempo: 116, shift: 0, vol: 1.1 },
  // a boulder run: through the gate with the idol, a run up to the octave; flattened, a tumble back down
  'run-gate': { voice: 'fiddle', oct: 4, steps: [0, 2, 4, 7, 4, 7], each: 0.15, vol: 1.1 },
  'run-caught': { voice: 'horn', oct: 3, steps: [7, 5, 4, 2, 0], each: 0.22, vol: 0.9 },
  // the avalanche: out between the horns, a celesta up the bright chord of the key (D in B minor);
  // buried, a squeezebox letting its breath go
  'avalanche-out': { voice: 'celesta', oct: 4, steps: [2, 4, 6, 9, 6, 9], each: 0.13, vol: 1.3 },
  'avalanche-buried': { voice: 'squeezebox', oct: 3, steps: [4, 2, 0], each: 0.3, vol: 0.9 },
  // the Yeti: freed, a fiddle up his theme's bright chord to a long top note; knocked out, a celesta
  // wobbling round and down like the stars round your head
  'yeti-freed': { voice: 'fiddle', theme: 'yeti', phrase: 'free', tempo: 132, shift: 0, vol: 1.1 },
  'yeti-out': { voice: 'celesta', oct: 4, steps: [9, 7, 9, 7, 4, 2, 4, 0], each: 0.14, vol: 1.2 },
};
