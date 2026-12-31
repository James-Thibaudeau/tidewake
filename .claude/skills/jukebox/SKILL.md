---
name: jukebox
description: Play and measure Tidewake's score in jukebox.html, which plays one music cue at a time (sea, weather, Sable, biomes, landmarks) and measures loudness offline without touching the save. Use whenever a change touches the music (themes, instruments, levels, cues in src/music/ or src/audio/), or the user asks how a cue sounds or wants the music tuned.
---

# Listen to the music

For how the score sounds, use the jukebox, not the game: `jukebox.html` on the
same dev server (`preview_start` the `tidewake` entry) plays one cue at a time
and never touches the save.

```js
jukebox.help()
jukebox.play('home', 3)                    // a cue at intensity 0-3; another play() changes on the next bar line
jukebox.play('grove', 1)                   // an island's cue: 1 is the beach, 2 the way up, 3 the top (0: Archway's storm cave)
jukebox.play('haven-walk', 2)              // a port's tune on foot (and harbour-walk): 2 in the streets, 3 near the bench at the top
jukebox.play('festival', 3)                // a festival's dance: 1 by day or streets away, 2 near the ring, 3 at it
jukebox.set({ rests: true, low: true })    // the long rests between statements, as in the game; the Low quality score
jukebox.set({ rain: true, night: true })   // a cue's colours (a cue without one plays as it is)
jukebox.set({ night: true, aurora: true }) // the northern lights' celesta and strings over the night's cue
jukebox.sting('whale')                     // a one-off phrase over whatever is on
jukebox.note('fiddle', 'A4')               // one instrument; no note = a run up its range
jukebox.sound('yeti-wail', { near: 0 })    // one of the Yeti's sound effects (audio/yeti.js), as the game plays it
jukebox.sound('dive-haul')                 // or one of a dive's (audio/dive.js); jukebox.under() muffles the world as a dive does, under(false) comes up
jukebox.sound('dash-lantern', { n: 8 })    // or one of a festival's (audio/festival.js)
await jukebox.measureSounds()              // each of them offline: loudness, peak, clipped
await jukebox.measure(30, ['storm', 'fog'])   // those cues (default: all, 60 s each), offline: loudness, peak, clipped
```

## Rules

- `measure()` works hidden but is slow there: about 15 s a cue. Measure a few at
  a time, or start it without `await`, keep the rows on `window` and read them
  back in a later call.
- You can't hear it. After changing a theme, an instrument or a level, run
  `jukebox.measure()` and keep the cues within about 2 dB of each other with no
  clipping, then say in the PR that nobody has listened. Every theme needs the
  user's ears before it counts as done.
- What the user wants from the score: upbeat and adventurous, not sleepy or sad;
  warm strings, not tinny ones. Open water should feel like a journey into the
  unknown, not lonely.
- Tunes and cues are data in `src/music/themes.js` (the sea, the weather, Sable)
  and `src/music/island-themes.js` (biomes and landmarks); the notation is
  explained at the top of `src/music/notation.js`. `node tools/check.mjs music`
  plays every cue through on paper.
- Which cue the game wants in a situation is `music-cues.js`; to check that in
  the running game, use `tidewake.debug.music()` (the `browser-test` skill).
