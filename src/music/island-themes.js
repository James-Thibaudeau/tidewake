// The islands' music, as data: a theme for each biome and each landmark, and
// the cues that play them ashore and at sea. music/themes.js merges these
// into THEMES and CUES and explains what a theme and a cue are made of. Pure:
// no audio, no DOM.
//
// A biome's cue is named after the biome (`cold`), a landmark's after the
// landmark (`grove`), and a landmark heard from the sea has `-sea` on the
// end. The director (music-cues.js) plays a landmark's own cue ashore if
// there is one and the biome's if not, so a landmark that becomes walkable
// only needs a cue with its name. Ashore the intensity follows the climb: 1
// on the beach, 2 on the way up, 3 at the top.
//
// Nobody has heard a note of this until it has been played in jukebox.html.

export const ISLAND_THEMES = {
  // ------------------------------------------------------------- biomes
  // Temperate: a walk over the downs on a bright morning. D major, the home
  // key. Each bar steps up a chord and skips back down it.
  meadow: {
    key: 'D major', steps: 8, beats: 4,
    phrases: {
      stroll: {
        chords: 'D | A | Bm | G',
        tune: 'F#5 - A5 - D6 - A5 F#5 | E5 - A5 - C#6 - A5 E5 | D5 - F#5 - B5 - A5 F#5 | G5 - B5 A5 G5 - E5 -',
      },
      skip: {
        chords: 'D | G | A | D',
        tune: 'F#5 - A5 - D6 - A5 F#5 | G5 - B5 - D6 - B5 G5 | A5 - C#6 B5 A5 - E5 C#5 | D5 - - F#5 D5 - - -',
      },
      lark: {
        chords: 'G | D | Em | A',
        tune: 'B5 - D6 B5 G5 - B5 - | A5 - F#5 A5 D6 - - A5 | G5 - E5 G5 B5 - G5 E5 | A5 - C#6 - E6 - C#6 A5',
      },
    },
  },

  // Rocky: windswept and stoic, a march in six along a clifftop. E Dorian,
  // every note high enough for the tin whistle.
  crag: {
    key: 'E dorian', steps: 6, beats: 2,
    phrases: {
      headland: {
        chords: 'Em | D | Em | Bm',
        tune: 'E5 - B5 - A5 G5 | F#5 - D5 - F#5 A5 | G5 - E5 - G5 B5 | D6 - B5 F#5 - -',
      },
      windward: {
        chords: 'Em | G | A | Em',
        tune: 'E5 - B5 - A5 G5 | B5 - D6 - B5 G5 | A5 - C#6 - A5 E5 | G5 - E5 E5 - -',
      },
      cairn: {
        chords: 'G | D | A | Bm',
        tune: 'D6 - B5 G5 - B5 | A5 - F#5 D5 - F#5 | E5 - A5 C#6 - E6 | D6 - B5 F#5 - B5',
      },
    },
  },

  // Tropical: bright and bouncy. G Mixolydian, and off the beat: the tune
  // lands on the first, third, fourth and sixth of eight, never the fifth.
  palm: {
    key: 'G mixolydian', steps: 8, beats: 4,
    phrases: {
      sway: {
        chords: 'G | F | C | G',
        tune: 'G4 - B4 D5 - D5 - B4 | A4 - C5 F5 - F5 - C5 | G5 - E5 C5 - E5 - G5 | D5 - B4 G4 - B4 D5 -',
      },
      splash: {
        chords: 'G | C | F | G',
        tune: 'B4 - D5 G5 - G5 - D5 | E5 - G5 C6 - C6 - G5 | A5 - F5 C5 - F5 - A5 | G5 - - D5 G5 - - -',
      },
      kite: {
        chords: 'C | G | Dm | F',
        tune: 'E5 - G5 C6 - G5 - E5 | D5 - G5 B5 - G5 - D5 | F5 - A5 D5 - F5 - A5 | C6 - A5 F5 - A5 C6 -',
      },
    },
  },

  // Volcanic: hot, low and tense. C Phrygian, whose second note sits a
  // half step over the first, so the tune keeps leaning on it. It prowls
  // rather than mourns: low mallets over hand drums.
  ember: {
    key: 'C phrygian', steps: 8, beats: 4,
    phrases: {
      prowl: {
        chords: 'Cm | Db | Cm | Bbm',
        tune: 'C4 - G4 - Ab4 G4 F4 G4 | Db4 - Ab4 - F4 - Db4 F4 | C4 - G4 - Bb4 Ab4 G4 Eb4 | F4 - Db4 - Bb3 - Db4 -',
      },
      vent: {
        chords: 'Cm | Eb | Db | Cm',
        tune: 'C4 - G4 - C5 - Bb4 G4 | Eb4 - G4 - Bb4 - G4 Eb4 | F4 - Ab4 - Db5 - Ab4 F4 | G4 - Eb4 - C4 - - -',
      },
      flare: {
        chords: 'Ab | Bbm | Db | Cm',
        tune: 'Eb5 - C5 Ab4 - C5 Eb5 - | F5 - Db5 Bb4 - Db5 F5 - | Ab4 - Db5 F5 - Db5 Ab4 - | G4 - C5 Eb5 - C5 G4 -',
      },
    },
  },

  // Cold: glassy and sparkling, in three. B minor, with a middle that
  // rests on G and reaches for its sharp fourth (the Lydian's note): wonder,
  // not gloom.
  rime: {
    key: 'B minor', steps: 6, beats: 3,
    phrases: {
      glint: {
        chords: 'Bm | G | D | A',
        tune: 'F#5 - B5 - D6 - | C#6 - B5 - G5 - | A5 - D6 - F#6 - | E6 - C#6 - A5 -',
      },
      frost: {
        chords: 'Bm | G | A | Bm',
        tune: 'F#5 - B5 - D6 - | G5 - C#6 - B5 - | A5 - E6 - C#6 - | B5 - - - F#5 -',
      },
      aurora: {
        chords: 'G | A | G | D',
        tune: 'B5 - D6 - G6 - | A6 - E6 - C#6 - | D6 - B5 - C#6 D6 | F#6 - - - D6 -',
      },
    },
  },

  // ---------------------------------------------------------- landmarks
  // Each opens on the first bar of grandfather's tune in its own key (the
  // same four steps up, in the same rhythm), because he went there first.

  // The Elder Grove: old, warm and woody. G major, a fourth under home.
  // The owl's two hoots answer the tune at the end of each bar (the `hoot`
  // layer of its cues).
  eldertree: {
    key: 'G major', steps: 8, beats: 4,
    phrases: {
      roots: {
        chords: 'G | C | Em | D',
        tune: 'G4 - - A4 B4 - D5 - | E5 - D5 C5 B4 - G4 - | G4 - B4 - E5 - D5 B4 | A4 - - - D5 - - -',
      },
      boughs: {
        chords: 'G | Em | C D | G',
        tune: 'B4 - D5 - G5 - - F#5 | E5 - G5 E5 B4 - - - | C5 - E5 G5 F#5 - D5 A4 | G4 - - - B4 - G4 -',
      },
      crown: {
        chords: 'C | G | Am | D',
        tune: 'E5 - G5 - C6 - B5 G5 | D5 - G5 - B5 - - G5 | A5 - C6 B5 A5 - E5 - | F#5 - A5 - C6 - A5 -',
      },
    },
  },

  // Archway Isle: wind, then something heroic. E Dorian. The first phrase
  // searches; the second strides out over the arch on long notes and wide
  // leaps, and a horn joins it at the top.
  keystone: {
    key: 'E dorian', steps: 8, beats: 4,
    phrases: {
      gust: {
        chords: 'Em | D | Em | A',
        tune: 'E5 - - F#5 G5 - B5 - | A5 - F#5 D5 - - F#5 A5 | G5 - E5 - B5 - - G5 | A5 - C#6 - E6 - - -',
      },
      span: {
        chords: 'G | D | A | Em',
        tune: 'B5 - - D6 G5 - B5 - | A5 - - D6 F#5 - A5 - | E6 - C#6 A5 - C#6 E6 - | E6 - D6 B5 E5 - - -',
      },
      stack: {
        chords: 'Em | G | Bm | A',
        tune: 'E5 - G5 B5 - G5 B5 E6 | D6 - B5 G5 - B5 D6 - | D6 - B5 F#5 - B5 D6 - | E6 - C#6 - A5 - C#6 -',
      },
    },
  },

  // The Sunken Temple: watery, mysterious, echoing. D Dorian, which has the
  // tropical islands' notes. Every other bar of the first phrase waits,
  // then answers from higher up, like an echo off wet stone.
  sunken: {
    key: 'D dorian', steps: 8, beats: 4,
    phrases: {
      pool: {
        chords: 'Dm | G | Dm | C',
        tune: 'D5 - - E5 F5 - A5 - | . . B5 - G5 - D5 - | D5 - - E5 F5 - A5 - | . . G5 - E5 - C5 -',
      },
      stair: {
        chords: 'Dm | Am | G | Dm',
        tune: 'A5 - F5 D5 - F5 A5 - | C6 - A5 E5 - A5 C6 - | B5 - G5 D5 - G5 B5 - | A5 - - - D5 - - -',
      },
      deep: {
        chords: 'F | G | Am | G',
        tune: 'A4 - C5 F5 - - C5 - | B4 - D5 G5 - - D5 - | C5 - E5 A5 - - E5 - | D5 - G5 B5 - - - -',
      },
    },
  },

  // Mount Cinderhorn: ritual drums. C Phrygian, in six, pounding: the tune
  // is low and plain so the drums can lead.
  cinder: {
    key: 'C phrygian', steps: 6, beats: 2,
    phrases: {
      rite: {
        chords: 'Cm | Db | Cm | Bbm',
        tune: 'C4 - Db4 Eb4 - G4 | Ab4 - F4 Db4 - F4 | C4 - Db4 Eb4 - G4 | F4 - Db4 Bb3 - Db4',
      },
      summon: {
        chords: 'Cm | Ab | Bbm | Cm',
        tune: 'G4 - C5 Eb5 - C5 | Ab4 - C5 Eb5 - Ab4 | Bb4 - Db5 F5 - Db5 | C5 - G4 C4 - -',
      },
    },
  },

  // Frostspire: a slow build. B minor. Three phrases, each starting higher
  // than the last, so the third is the peak.
  spire: {
    key: 'B minor', steps: 8, beats: 4,
    phrases: {
      foot: {
        chords: 'Bm | G | D | A',
        tune: 'B4 - - C#5 D5 - F#5 - | G5 - - F#5 D5 - B4 - | A4 - - D5 F#5 - A5 - | E5 - - - C#5 - E5 -',
      },
      rise: {
        chords: 'Bm | D | G | A',
        tune: 'B4 - D5 - F#5 - B5 - | A5 - F#5 - D5 - A5 - | B5 - G5 - D5 - G5 B5 | C#6 - A5 - E5 - A5 C#6',
      },
      peak: {
        chords: 'G | A | D | Bm',
        tune: 'D6 - B5 G5 - B5 D6 - | E6 - C#6 A5 - C#6 E6 - | F#6 - D6 A5 - D6 F#6 - | D6 - B5 - F#5 - B5 -',
      },
    },
  },
};

export const ISLAND_CUES = {
  // ------------------------------------------------- ashore, by biome
  // An ordinary island plays its biome's theme, a little thinner than a
  // landmark's: the tune from the beach, more with the climb.

  // Temperate: flute over a harp, and a fiddle joins at the top.
  temperate: {
    theme: 'meadow', tempo: 104, gain: 0.8, calm: true,
    form: ['stroll', 'skip', 'lark', 'skip'], rest: [12, 30],
    drift: 'D | G | D | A',
    layers: {
      bed: { voice: 'strings', vol: 0.28, oct: 3 },
      bass: { voice: 'harp', vol: 0.75, from: 1, oct: 2, pattern: '1 - - 5 8 - 5 -' },
      melody: { voice: 'flute', vol: 1, from: 1 },
      counter: { voice: 'harp', vol: 0.5, from: 2, oct: 3, pattern: '1 5 8 5 3 5 8 5' },
      descant: { voice: 'fiddle', vol: 0.6, from: 3 },
      rhythm: { vol: 0.28, from: 3, pattern: 'd . s . . s s .' },
    },
  },

  // Rocky: a tin whistle over a drone, and a bodhrán once you're climbing.
  rocky: {
    theme: 'crag', tempo: 84, gain: 1.06,
    form: ['headland', 'windward', 'cairn', 'windward'], rest: [12, 30],
    drift: 'Em | Em | D | Em',
    layers: {
      bed: { voice: 'strings', vol: 0.4, oct: 2 },
      bass: { voice: 'guitar', vol: 0.7, from: 1, oct: 2, pattern: '1 - - 5 - -' },
      melody: { voice: 'whistle', vol: 0.9, from: 1 },
      rhythm: { vol: 0.34, from: 2, pattern: 'b . s b s s' },
      counter: { voice: 'harp', vol: 0.45, from: 3, oct: 3, pattern: '. 5 8 . 5 3' },
    },
  },

  // Tropical: a steel drum over marimba and ukulele, and a shaker.
  tropical: {
    theme: 'palm', tempo: 112, gain: 1,
    form: ['sway', 'splash', 'kite', 'splash'], rest: [12, 30],
    drift: 'G | F | G | C',
    layers: {
      bed: { voice: 'strings', vol: 0.24, oct: 3 },
      bass: { voice: 'marimba', vol: 0.8, from: 1, oct: 2, pattern: '1 - - 1 5 - 8 -' },
      melody: { voice: 'steeldrum', vol: 1.1, from: 1 },
      counter: { voice: 'ukulele', vol: 0.55, from: 1, oct: 4, pattern: '. 3 5 . 3 5 . 3' },
      rhythm: { vol: 0.3, from: 2, pattern: 's . s s . s s .' },
      descant: { voice: 'marimba', vol: 0.5, from: 3, shift: -12 },
    },
  },

  // Volcanic: low marimbas and hand drums over a bowed drone.
  volcanic: {
    theme: 'ember', tempo: 96, gain: 0.92,
    form: ['prowl', 'vent', 'flare', 'vent'], rest: [12, 30],
    drift: 'Cm | Cm | Db | Cm',
    layers: {
      bed: { voice: 'strings', vol: 0.4, oct: 2 },
      bass: { voice: 'marimba', vol: 0.9, from: 1, oct: 2, pattern: '1 - . 1 - . 5 -' },
      rhythm: { vol: 0.4, from: 1, pattern: 'd . . d . b d .' },
      melody: { voice: 'marimba', vol: 1.2, from: 1 },
      drums: { vol: 0.3, from: 2, pattern: '. s b . s . b s' },
      descant: { voice: 'fiddle', vol: 0.5, from: 3 },
    },
  },

  // Cold: a celesta over harp and strings, and a music box at the top.
  cold: {
    theme: 'rime', tempo: 100, gain: 1.1,
    form: ['glint', 'frost', 'aurora', 'frost'], rest: [12, 30],
    drift: 'Bm | G | Bm | A',
    layers: {
      bed: { voice: 'strings', vol: 0.34, oct: 3 },
      bass: { voice: 'harp', vol: 0.7, from: 1, oct: 2, pattern: '1 - - - 5 -' },
      melody: { voice: 'celesta', vol: 1.1, from: 1 },
      counter: { voice: 'harp', vol: 0.42, from: 2, oct: 3, pattern: '. 5 8 5 3 5' },
      descant: { voice: 'musicbox', vol: 0.4, from: 3, shift: 12 },
    },
  },

  // --------------------------------------------- landmarks, ashore
  // The Elder Grove. On the ground: a fiddle, low and warm, over a harp.
  // On the trunk's spiral the harp rolls and the owl hoots. In the crown a
  // flute takes the tune up an octave, with a soft drum.
  grove: {
    theme: 'eldertree', tempo: 88, gain: 0.92, calm: true,
    form: ['roots', 'boughs', 'crown', 'boughs'], rest: [10, 25],
    drift: 'G | C | G | D',
    layers: {
      bed: { voice: 'strings', vol: 0.3, oct: 3 },
      bass: { voice: 'harp', vol: 0.75, from: 1, oct: 2, pattern: '1 - - - 5 - 8 -' },
      melody: { voice: 'fiddle', vol: 1, from: 1 },
      hoot: { voice: 'flute', vol: 0.5, from: 2, oct: 4, pattern: '. . . . . 1 1 -' },
      counter: { voice: 'harp', vol: 0.5, from: 2, oct: 3, pattern: '1 5 8 5 3 5 8 5' },
      descant: { voice: 'flute', vol: 0.5, from: 3, shift: 12 },
      rhythm: { vol: 0.26, from: 3, pattern: 'd . . s . . s .' },
    },
  },

  // Archway Isle. In the cove: the whistle and the wind (the director drops
  // it to the drone alone in the storm cave). On the cliffs a bodhrán and a
  // guitar; on top of the arch a horn takes the tune, with drums.
  archway: {
    theme: 'keystone', tempo: 100, gain: 1,
    form: ['gust', 'span', 'stack', 'span'], rest: [10, 25],
    drift: 'Em | Em | D | Em',
    layers: {
      bed: { voice: 'strings', vol: 0.42, oct: 2 },
      bass: { voice: 'guitar', vol: 0.7, from: 1, oct: 2, pattern: '1 - - - 5 - - -' },
      melody: { voice: 'whistle', vol: 0.9, from: 1 },
      rhythm: { vol: 0.34, from: 2, pattern: 'b . . b . . b .' },
      counter: { voice: 'guitar', vol: 0.45, from: 2, oct: 3, pattern: '1 5 8 5 3 5 8 5' },
      descant: { voice: 'horn', vol: 0.8, from: 3, shift: -12 },
      drums: { vol: 0.3, from: 3, pattern: 'd . s . d . s s' },
    },
  },

  // Tumbledown Key (no landmark: the level names this cue itself). The
  // tropical tune, slower and lower, on a marimba over hand drums: the
  // beach. Up the terraces a ukulele and a shaker join; at the shrine a
  // steel drum takes the tune back up, with a horn under it.
  tumbledown: {
    theme: 'palm', tempo: 100, gain: 1,
    form: ['sway', 'kite', 'splash', 'kite'], rest: [10, 25],
    drift: 'G | F | G | C',
    layers: {
      bed: { voice: 'strings', vol: 0.3, oct: 2 },
      bass: { voice: 'marimba', vol: 0.8, from: 1, oct: 2, pattern: '1 - - 5 - - 8 -' },
      melody: { voice: 'marimba', vol: 1.1, from: 1, shift: -12 },
      rhythm: { vol: 0.3, from: 1, pattern: 'd . . d . d . .' },
      counter: { voice: 'ukulele', vol: 0.5, from: 2, oct: 4, pattern: '. 3 5 . 3 5 . 3' },
      shaker: { vol: 0.24, from: 2, pattern: 's . s s . s s .' },
      descant: { voice: 'steeldrum', vol: 0.8, from: 3 },
      horn: { voice: 'horn', vol: 0.5, from: 3, shift: -12 },
    },
  },

  // The walkable wreck: grandfather's tune, slowly, on one guitar and
  // nothing else.
  wreck: {
    theme: 'tidewake', tempo: 66, gain: 1.7, plain: true,
    form: ['a', 'a2', 'b', 'a3'], rest: [10, 25],
    drift: 'D | D | D | D',
    layers: {
      melody: { voice: 'guitar', vol: 1.5, from: 0 },
    },
  },

  // ------------------------------------- landmarks, heard from the sea
  // Fewer layers than ashore, and the director plays more of them the
  // nearer you sail.

  'grove-sea': {
    theme: 'eldertree', tempo: 88, gain: 0.92, calm: true,
    form: ['roots', 'boughs', 'crown', 'boughs'], rest: [15, 35],
    drift: 'G | C | G | D',
    layers: {
      bed: { voice: 'strings', vol: 0.3, oct: 3 },
      bass: { voice: 'harp', vol: 0.7, from: 1, oct: 2, pattern: '1 - - - 5 - 8 -' },
      melody: { voice: 'flute', vol: 0.9, from: 1 },
      hoot: { voice: 'flute', vol: 0.45, from: 2, oct: 4, pattern: '. . . . . 1 1 -' },
      counter: { voice: 'harp', vol: 0.45, from: 3, oct: 3, pattern: '1 5 8 5 3 5 8 5' },
    },
  },

  'archway-sea': {
    theme: 'keystone', tempo: 100, gain: 1.15,
    form: ['gust', 'span', 'stack', 'span'], rest: [15, 35],
    drift: 'Em | Em | D | Em',
    layers: {
      bed: { voice: 'strings', vol: 0.4, oct: 2 },
      bass: { voice: 'guitar', vol: 0.7, from: 1, oct: 2, pattern: '1 - - - 5 - - -' },
      melody: { voice: 'whistle', vol: 0.85, from: 1 },
      rhythm: { vol: 0.3, from: 2, pattern: 'b . . b . . b .' },
      descant: { voice: 'horn', vol: 0.7, from: 3, shift: -12 },
    },
  },

  // The Sunken Temple: a steel drum over a marimba, a celesta an octave up
  // like light on the water.
  'temple-sea': {
    theme: 'sunken', tempo: 84, gain: 1.36,
    form: ['pool', 'stair', 'deep', 'stair'], rest: [15, 35],
    drift: 'Dm | Dm | G | Dm',
    layers: {
      bed: { voice: 'strings', vol: 0.32, oct: 3 },
      bass: { voice: 'marimba', vol: 0.8, from: 1, oct: 2, pattern: '1 - - - 5 - - -' },
      melody: { voice: 'steeldrum', vol: 1.1, from: 1 },
      counter: { voice: 'ukulele', vol: 0.45, from: 2, oct: 4, pattern: '. 1 . 3 . 5 . 3' },
      descant: { voice: 'celesta', vol: 0.4, from: 2, shift: 12 },
      rhythm: { vol: 0.26, from: 3, pattern: '. . s . . . s s' },
    },
  },

  // Mount Cinderhorn: the drums come first, then a low horn.
  'cinderhorn-sea': {
    theme: 'cinder', tempo: 72, gain: 0.81,
    form: ['rite', 'summon', 'rite', 'summon'], rest: [15, 35],
    drift: 'Cm | Cm | Db | Cm',
    layers: {
      bed: { voice: 'strings', vol: 0.42, oct: 2 },
      bass: { voice: 'marimba', vol: 0.9, from: 1, oct: 2, pattern: '1 - - 1 - 5' },
      rhythm: { vol: 0.42, from: 1, pattern: 'd . . d . b' },
      melody: { voice: 'marimba', vol: 1.2, from: 1 },
      drums: { vol: 0.3, from: 2, pattern: '. s s . s s' },
      descant: { voice: 'horn', vol: 0.7, from: 3, shift: -12 },
    },
  },

  // Frostspire: a celesta over harp and strings, a music box on top.
  'frostspire-sea': {
    theme: 'spire', tempo: 80, gain: 1.19,
    form: ['foot', 'rise', 'peak', 'rise'], rest: [15, 35],
    drift: 'Bm | G | Bm | A',
    layers: {
      bed: { voice: 'strings', vol: 0.36, oct: 3 },
      bass: { voice: 'harp', vol: 0.75, from: 1, oct: 2, pattern: '1 - - - 5 - - -' },
      melody: { voice: 'celesta', vol: 1.1, from: 1 },
      counter: { voice: 'harp', vol: 0.42, from: 2, oct: 3, pattern: '. 5 8 5 . 5 8 5' },
      descant: { voice: 'musicbox', vol: 0.4, from: 3, shift: 12 },
    },
  },
};

// The region colours the sea: near an island of a biome (and in the far
// north and south, wherever you are) the coastal and open cues swap some of
// their instruments for that biome's. The tune and the key stay, so one
// colour gives way to another over two bars with no break. Each entry is
// the layers to change, and the cue's level (set by measuring). Temperate is
// the sea as it is written.
export const SEA_COLOURS = {
  rocky: {
    coastal: { gain: 1.1, layers: { bed: { voice: 'strings' }, melody: { voice: 'whistle', vol: 0.9, shift: 12 }, rhythm: { pattern: 'b . . b . . b .' } } },
    open: { gain: 1, layers: { melody: { voice: 'whistle', vol: 0.8, shift: 12 }, descant: { voice: 'fiddle', vol: 0.7, shift: 0 } } },
  },
  tropical: {
    coastal: { gain: 1.35, layers: { melody: { voice: 'steeldrum', vol: 1.2 }, counter: { voice: 'ukulele', oct: 4, pattern: '. 1 3 - 5 3 1 -' }, rhythm: { pattern: 's . s s . s s .' } } },
    open: { gain: 1, layers: { counter: { voice: 'marimba' }, drums: { pattern: 's . s s . s . s' }, descant: { voice: 'steeldrum', vol: 0.6, from: 1, shift: -12 } } },
  },
  volcanic: {
    coastal: { gain: 1.05, layers: { bass: { voice: 'marimba' }, melody: { voice: 'marimba', vol: 1.3, shift: -12 }, rhythm: { pattern: 'd . . d . . d .' } } },
    open: { gain: 0.93, layers: { bass: { voice: 'marimba' }, counter: { voice: 'marimba' }, rhythm: { pattern: 'd . . d . . d .' } } },
  },
  cold: {
    coastal: { gain: 1.14, layers: { bed: { voice: 'strings' }, melody: { voice: 'celesta', vol: 1.2 }, counter: { voice: 'musicbox', oct: 5 } } },
    open: { gain: 1, layers: { counter: { voice: 'celesta', oct: 4 }, descant: { voice: 'musicbox', vol: 0.45, from: 2, shift: 12 } } },
  },
};
