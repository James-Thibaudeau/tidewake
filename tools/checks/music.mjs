// The score (music/, music-cues.js): every theme is written properly and
// stays in its key, every cue plays through with each note inside its
// instrument's range, the layers come in by intensity, a statement is
// followed by a rest on the bed, changes of cue happen as designed (in the
// same key, to another key, to silence), each band of the sea gets its cue,
// every biome and landmark has a theme of its own (ashore, where it grows
// with the climb, and at sea), and sailing back and forth across the edge
// of a band, an island's colour or a landmark's theme never makes the music
// flip more than once a crossing; the avalanche's cue is a dash that comes in over the
// cold islands' with no break; and the Yeti's fight has a scamper of its own that grows a
// layer with each of his tempers, comes in over the climb's cue with no break, and has its
// two stings and his sounds; and a festival's dance is one quick tune for every port, a layer more
// the nearer the ring once it is dark, with no layer flicked on and off at a mark, and has its
// sounds. It can't hear any of it.
import { join } from 'node:path';
import { SRC, load, source } from './lib/source.mjs';

export default async function music() {
  const errors = [];
  const expect = (ok, msg) => { if (!ok) errors.push(msg); };
  const N = await load('music/notation.js');
  const { THEMES, CUES, RANGES, DRUMS, STINGS } = await load('music/themes.js');
  const { Score, compileCue, EXTRAS, SKY, stingNotes } = await load('music/score.js');
  const { cueFor, CueHold, seaPlace } = await load('music-cues.js');
  const { VOICES } = await load('audio/instruments.js');
  const { MUSIC, ASHORE_BIOMES, WORLD_HALF } = await load('config.js');
  const Z = await load('sea-zones.js');
  const throws = (fn) => { try { fn(); return false; } catch { return true; } };

  // the notation itself
  expect(N.noteMidi('A4') === 69 && N.noteMidi('C4') === 60 && N.noteMidi('F#4') === 66 && N.noteMidi('Bb3') === 58, 'noteMidi: A4 is 69, C4 60, F#4 66, Bb3 58');
  expect(Math.abs(N.hz(69) - 440) < 1e-9 && Math.abs(N.hz(57) - 220) < 1e-9, 'hz: A4 is 440 Hz');
  for (const [key, want] of [['D major', 0], ['B minor', 0], ['E dorian', 0], ['G mixolydian', -2], ['A dorian', 5], ['C phrygian', 6]]) {
    expect(N.keyShift(key) === want, `keyShift('${key}') is ${N.keyShift(key)}, not ${want}: one-shots would be played in the wrong key`);
  }
  expect(throws(() => N.parseBars('D4 . .', 4)), 'parseBars must refuse a bar with the wrong number of steps');
  expect(throws(() => N.parseBars('. - D4 .', 4)), 'parseBars must refuse a hold with no note before it');
  expect(throws(() => N.parseChord('H')) && throws(() => N.noteMidi('D')), 'a bad chord or note name must throw');

  // themes: bars of chords match bars of tune, and nothing strays from the key
  for (const [id, T] of Object.entries(THEMES)) {
    let key;
    try { key = N.parseKey(T.key); } catch (e) { errors.push(`theme ${id}: ${e.message}`); continue; }
    for (const [pid, P] of Object.entries(T.phrases)) {
      try {
        const chords = N.parseChords(P.chords), tune = N.parseTune(P.tune, T.steps);
        expect(chords.length === tune.length, `theme ${id}, phrase ${pid}: ${chords.length} bars of chords, ${tune.length} of tune`);
        for (const n of tune.flat()) expect(key.scale.includes(n.midi % 12), `theme ${id}, phrase ${pid}: ${N.noteName(n.midi)} is not in ${T.key}`);
        for (const c of chords.flat()) expect(key.scale.includes(c.root), `theme ${id}, phrase ${pid}: the chord ${c.name} is not in ${T.key}`);
      } catch (e) { errors.push(`theme ${id}, phrase ${pid}: ${e.message}`); }
    }
  }
  for (const v of [...Object.keys(RANGES), ...Object.values(DRUMS)]) expect(VOICES[v], `"${v}" has a range or a drum letter but audio/instruments.js has no such voice`);
  for (const [v, V] of Object.entries(VOICES)) expect(RANGES[v] || Object.values(DRUMS).includes(v), `the voice "${v}" (${V.kind}) has no range in music/themes.js and is not a drum`);

  // every cue, played through on paper
  let bars = 0;
  const inRange = (name, b) => {
    for (const e of b.events) {
      if (e.midi == null) { expect(Object.values(DRUMS).includes(e.voice), `cue ${name}: a note without a pitch on "${e.voice}"`); continue; }
      const R = RANGES[e.voice];
      if (!R) { errors.push(`cue ${name}: no range for "${e.voice}"`); continue; }
      const [lo, hi] = R.map(N.noteMidi);
      expect(e.midi >= lo && e.midi <= hi, `cue ${name}, ${e.layer}: ${N.noteName(e.midi)} is outside the ${e.voice}'s range (${R.join(' to ')})`);
      expect(e.at >= 0 && e.at < b.seconds && e.vol > 0, `cue ${name}, ${e.layer}: a note at ${e.at.toFixed(2)} s in a bar of ${b.seconds.toFixed(2)} s, volume ${e.vol}`);
    }
  };
  for (const name of Object.keys(CUES)) {
    let C;
    try { C = compileCue(name); } catch (e) { errors.push(e.message); continue; }
    for (let level = 0; level <= 3; level++) {
      for (const low of [false, true]) {
        const S = new Score(11 + level);
        S.setCue(name);
        const heard = new Set();
        for (let i = 0; i < 60; i++) {
          const b = S.nextBar(level, { low, rests: false });
          bars++;
          inRange(name, b);
          for (const e of b.events) heard.add(e.layer);
        }
        // nothing but the bed until the tune can start; then every layer whose turn it is
        const tune = level >= (C.layers.melody?.from ?? 1);
        const want = Object.keys(C.layers).filter((id) => (id === 'bed' || tune) && C.layers[id].from <= level && !(low && EXTRAS.includes(id)));
        expect([...heard].sort().join() === want.sort().join(), `cue ${name} at intensity ${level}${low ? ' on Low' : ''}: heard ${[...heard].sort().join(', ')}, expected ${want.join(', ')}`);
      }
    }
    // a statement, then a rest on the bed alone for about as long as the cue says
    const S = new Score(5);
    S.setCue(name);
    const rests = [];
    let run = 0, played = false;
    for (let t = 0; t < 1200; ) {
      const b = S.nextBar(2);
      t += b.seconds;
      if (b.phase === 'play') { if (played && run) rests.push(run); run = 0; played = true; } else { run += b.seconds; expect(b.layers.join() === (C.layers.bed ? 'bed' : ''), `cue ${name}: ${b.layers.join(', ') || 'nothing'} playing during a rest`); }
    }
    // (an `eager` cue is for something that won't wait: it starts on its tune and never rests)
    if (C.eager) { expect(!rests.length && S.nextBar(2).phase === 'play', `cue ${name}: it is eager, and rested ${rests.length} times in twenty minutes`); continue; }
    expect(rests.length >= 2, `cue ${name}: only ${rests.length} rests in twenty minutes`);
    for (const r of rests) expect(r >= C.rest[0] - 0.01 && r <= C.rest[1] + C.barSec, `cue ${name}: a rest of ${r.toFixed(0)} s, outside ${C.rest.join('-')} s`);
  }

  // changes of cue, on the bar line
  const keyOf = (a) => compileCue(a).key;
  const same = Object.keys(CUES).filter((a) => CUES[a].layers.bed && THEMES[CUES[a].theme]);
  const pair = (alike) => {
    for (const a of same) for (const b of same) if (a !== b && (keyOf(a) === keyOf(b)) === alike) return [a, b];
    return null;
  };
  const run = (from, to, n) => {
    const S = new Score(3), out = [];
    S.setCue(from);
    for (let i = 0; i < 4; i++) S.nextBar(2, { rests: false });
    S.setCue(to);
    for (let i = 0; i < n; i++) out.push(S.nextBar(2, { rests: false }));
    return out;
  };
  const near = pair(true), far = pair(false);
  if (near) {
    const [a, b] = near, out = run(a, b, 3), old = CUES[a].layers.bed.voice;
    expect(out[0].cue === b, `${a} to ${b} (the same key): the new cue should start on the next bar, not "${out[0].cue}"`);
    if (old !== CUES[b].layers.bed.voice) {
      expect(out[0].events.some((e) => e.voice === old) && out[1].events.some((e) => e.voice === old), `${a} to ${b}: the old bed (${old}) should die away under the new cue for two bars`);
      expect(!out[2].events.some((e) => e.voice === old && e.layer === 'bed'), `${a} to ${b}: the old bed (${old}) is still there in the third bar`);
    }
  }
  if (far) {
    const [a, b] = far, out = run(a, b, 3), ka = N.parseKey(keyOf(a)), kb = N.parseKey(keyOf(b));
    expect(out.map((x) => `${x.cue}:${x.phase}`).slice(0, 2).join() === `${a}:leaving,${a}:pivot` && out[2].cue === b, `${a} to ${b} (another key): expected a bar of bed, a pivot bar, then ${b}; got ${out.map((x) => `${x.cue}:${x.phase}`).join(', ')}`);
    expect(out[0].layers.join() === 'bed', `${a} to ${b}: the tune should drop out first`);
    for (const e of out[1].events) expect(ka.scale.includes(e.midi % 12) && kb.scale.includes(e.midi % 12), `${a} to ${b}: the pivot note ${N.noteName(e.midi)} is not in both keys`);
    inRange(`${a} to ${b}`, out[1]);
  }
  const first = Object.keys(CUES)[0];
  if (first) {
    const out = run(first, null, 3);
    expect(out[0].phase === 'out' && out[1].cue === null && !out[1].events.length, `${first} to silence: expected one bar going out, then nothing; got ${out.map((x) => `${x.cue}:${x.phase}`).join(', ')}`);
  }

  // a cue in another key than its theme's: every note moved by the same amount (or, in
  // another mode, to the same step of that mode), and still in the key
  for (const [name, Q] of Object.entries(CUES)) {
    if (!Q.key || errors.length) continue;
    const C = compileCue(name), T = THEMES[Q.theme], semis = N.noteMidi(Q.key.split(' ')[0] + '4') - N.noteMidi(T.key.split(' ')[0] + '4');
    const from = N.parseKey(T.key), moved = N.parseKey(Q.key.split(' ')[0] + ' ' + from.mode), mode = C.keyInfo.mode;
    for (const id of Q.form) {
      const was = N.parseTune(T.phrases[id].tune, T.steps).flat(), now = C.phrases[id].tune.flat();
      const step = (midi) => moved.scale.indexOf((((midi + semis) % 12) + 12) % 12);
      expect(now.every((n, i) => mode === from.mode ? (((n.midi - was[i].midi - semis) % 12) + 12) % 12 === 0 : C.keyInfo.scale.indexOf(n.midi % 12) === step(was[i].midi)), `cue ${name}: phrase ${id} is not its theme moved from ${T.key} to ${Q.key}`);
      for (const n of now) expect(C.keyInfo.scale.includes(n.midi % 12), `cue ${name}: ${N.noteName(n.midi)} is not in ${Q.key}`);
      for (const c of C.phrases[id].chords.flat()) expect(C.keyInfo.scale.includes(c.root), `cue ${name}: a chord on ${N.noteName(c.root + 60)} is not in ${Q.key}`);
    }
  }

  // colours. Rain: a major cue turns Dorian on the same note and every cue loses its
  // drums. Night: a calm cue slows, loses its drums and gains a celesta. A plain cue
  // has neither, and both are still in range.
  const isDrum = (e) => e.midi == null;
  let coloured = 0;
  for (const name of Object.keys(CUES)) {
    if (errors.length) break;
    const Q = CUES[name], C = compileCue(name);
    for (const colour of [{ rain: true }, { night: true }, { rain: true, night: true }]) {
      const V = compileCue(name, colour), S = new Score(9), heard = [];
      S.setCue(name);
      for (let i = 0; i < 40; i++) { const b = S.nextBar(3, { rests: false, ...colour }); bars++; inRange(`${name} (${Object.keys(colour).join(' and ')})`, b); heard.push(...b.events); expect(Math.abs(b.seconds - V.barSec) < 1e-9, `cue ${name}: a bar of ${b.seconds} s, not ${V.barSec}`); }
      const rain = colour.rain && !Q.plain, night = colour.night && !!Q.calm;
      if (rain || night) coloured++;
      expect(V.rain === !!rain && V.night === !!night, `cue ${name}: asked for ${JSON.stringify(colour)}, got rain ${V.rain}, night ${V.night}`);
      if (!rain && !night) { expect(V === C, `cue ${name} should have no colour for ${JSON.stringify(colour)}`); continue; }
      expect(!heard.some(isDrum), `cue ${name}, ${Object.keys(colour).join(' and ')}: the drums should drop out`);
      if (rain && C.keyInfo.mode === 'major') {
        expect(V.keyInfo.mode === 'dorian' && V.keyInfo.tonic === C.keyInfo.tonic, `cue ${name} in the rain: ${V.key}, expected the Dorian on the same note as ${C.key}`);
        expect(N.keyShift(V.key) === N.keyShift(C.key) - 2 || N.keyShift(V.key) === N.keyShift(C.key) + 10, `cue ${name} in the rain: one-shots would not follow it to ${V.key}`);
      }
      for (const e of heard) if (!isDrum(e) && e.layer !== 'melody' && e.layer !== 'descant' && e.layer !== 'night') expect(V.keyInfo.scale.includes(Math.round(e.midi) % 12), `cue ${name}, ${Object.keys(colour).join(' and ')}: ${N.noteName(e.midi)} (${e.layer}) is not in ${V.key}`);
      for (const n of Object.values(V.phrases).flatMap((P) => P.tune.flat())) expect(V.keyInfo.scale.includes(n.midi % 12), `cue ${name}, ${Object.keys(colour).join(' and ')}: the tune's ${N.noteName(n.midi)} is not in ${V.key}`);
      if (night) {
        expect(Math.abs(V.barSec - C.barSec / 0.85) < 1e-9, `cue ${name} at night should be slower`);
        expect(heard.some((e) => e.layer === 'night' && e.voice === 'celesta'), `cue ${name} at night should gain a celesta`);
      }
    }
  }
  expect(coloured >= 4, `only ${coloured} coloured versions of cues: the calm cues should have rain and night`);

  // the northern lights: a celesta's arpeggio and a pad of strings laid over whatever cue is
  // on, in its chords and on their instruments, through the rests too; on Low the celesta
  // alone. The cue under them plays as it did. A plain cue (a storm, the fog) has none.
  let lit = 0;
  for (const name of Object.keys(CUES)) {
    if (errors.length) break;
    const Q = CUES[name];
    for (const colour of [{ aurora: true }, { aurora: true, night: true }, { aurora: true, rain: true }]) {
      const V = compileCue(name, colour), U = compileCue(name, { ...colour, aurora: false }), what = `cue ${name} under the northern lights${colour.night ? ' at night' : colour.rain ? ' in the rain' : ''}`;
      if (Q.plain || !Q.layers.bed) { expect(V === U && !V.aurora, `${what}: a plain cue, or one with no bed, should have no such colour`); continue; }
      lit++;
      expect(V.aurora && V.layers.aurora?.voice === SKY.aurora.voice && V.layers.glow?.voice === SKY.glow.voice, `${what}: should gain a ${SKY.aurora.voice} and ${SKY.glow.voice}`);
      expect(V.key === U.key && V.barSec === U.barSec && Object.keys(U.layers).every((id) => V.layers[id] === U.layers[id]), `${what}: the cue under them should be unchanged`);
      for (const low of [false, true]) {
        const S = new Score(13), T = new Score(13), heard = new Set();
        S.setCue(name); T.setCue(name);
        for (let i = 0; i < 48; i++) {
          const b = S.nextBar(2, { low, rests: true, ...colour }), plain = T.nextBar(2, { low, rests: true, ...colour, aurora: false });
          bars++;
          inRange(what, b);
          const sky = b.events.filter((e) => e.layer === 'aurora' || e.layer === 'glow');
          for (const e of sky) { heard.add(e.layer); expect(V.keyInfo.scale.includes(e.midi % 12), `${what}: ${N.noteName(e.midi)} (${e.layer}) is not in ${V.key}`); }
          if (b.phase === 'rest' || b.phase === 'play') {
            expect(sky.some((e) => e.layer === 'aurora') && b.layers.includes('aurora'), `${what}${low ? ' on Low' : ''}: no celesta in a bar of ${b.phase}`);
            expect(sky.some((e) => e.layer === 'glow') === !low, `${what}${low ? ' on Low: the strings should be left out' : ': no strings in a bar of ' + b.phase}`);
          }
          // the same seed without the lights plays the same bars of the cue itself
          expect(b.phase === plain.phase && b.events.length - sky.length === plain.events.length, `${what}: the cue itself played differently (${b.phase}, ${b.events.length - sky.length} notes; without the lights ${plain.phase}, ${plain.events.length})`);
        }
        expect(heard.has('aurora'), `${what}: the celesta never played`);
      }
    }
  }
  expect(lit >= 30, `only ${lit} cues take the northern lights' colour`);
  for (const cue of ['open', 'open-cold', 'coastal-cold', 'reach', 'frostspire-sea', 'cold']) expect(CUES[cue] && compileCue(cue, { aurora: true, night: true }).aurora, `the ${cue} cue is heard in the cold north and should take the northern lights' colour`);
  for (const [steps, pattern] of Object.entries(SKY.aurora.patterns)) expect(N.parseBars(pattern, Number(steps)).length === 1, `SKY.aurora.patterns[${steps}] should be one bar of ${steps} steps`);
  for (const T of Object.values(THEMES)) expect(SKY.aurora.patterns[T.steps], `no northern lights arpeggio for a bar of ${T.steps} steps`);
  expect(EXTRAS.includes('glow') && !EXTRAS.includes('aurora'), 'Low should keep the celesta and leave out the strings');

  // the avalanche: Frostspire's tune at a dash. It can't wait or rest, has its drums all through, comes in over the
  // climb's cue with no bar of bed between (the same key), is quicker than the boulder's, and has its two stings
  {
    const A = CUES.avalanche, C = A && compileCue('avalanche'), drum = (id) => C?.layers[id]?.steps?.every((n) => DRUMS[n.what]);
    expect(A?.theme === 'spire' && A.eager && A.urgent && A.plain, 'the avalanche cue should be Frostspire\'s theme (spire), eager, urgent and plain');
    if (C) {
      expect(drum('rhythm') && drum('drums') && C.layers.rhythm.from === 0 && C.layers.drums.from === 0, 'the avalanche cue should have its drums all through (rhythm and drums from 0)');
      expect(Object.values(C.layers).some((Y) => Y.from === 3) && Object.values(C.layers).filter((Y) => Y.from <= 2).length < Object.keys(C.layers).length, 'the avalanche cue should have a layer more once the snow is close (from: 3)');
      for (const from of ['cold', 'frostspire'].filter((id) => CUES[id])) {
        expect(keyOf(from) === C.key, `the avalanche cue is in ${C.key} and "${from}", the cue it comes in over, in ${keyOf(from)}: there would be a bar of bed between them`);
        const out = run(from, 'avalanche', 2);
        expect(out[0].cue === 'avalanche' && out[0].phase === 'play' && out[0].layers.includes('melody'), `${from} to avalanche: its tune should start on the next bar; got ${out[0].cue}:${out[0].phase} with ${out[0].layers.join(', ')}`);
      }
      expect(A.tempo > CUES.run.tempo, `the avalanche cue (${A.tempo}) should be quicker than the boulder's (${CUES.run.tempo}): you slide faster than you run`);
    }
    for (const id of ['avalanche-out', 'avalanche-buried']) expect(STINGS[id], `no sting "${id}" for the avalanche`);
  }

  // the one-off phrases: over a cue in any key, every note on its instrument and in that key
  let stung = 0;
  for (const [id, S] of Object.entries(STINGS)) {
    const R = RANGES[S.voice];
    expect(R, `sting ${id}: no range for "${S.voice}"`);
    if (!R) continue;
    for (let tonic = 0; tonic < 12; tonic++) for (const mode of Object.keys(N.MODES)) {
      const key = N.noteName(60 + tonic).slice(0, -1) + ' ' + mode, K = N.parseKey(key);
      let notes;
      try { notes = stingNotes(id, key); } catch (e) { errors.push(e.message); break; }
      expect(notes.length > 0, `sting ${id}: no notes`);
      for (const n of notes) {
        stung++;
        expect(n.midi >= N.noteMidi(R[0]) && n.midi <= N.noteMidi(R[1]), `sting ${id} over ${key}: ${N.noteName(n.midi)} is outside the ${S.voice}'s range`);
        expect(K.scale.includes(n.midi % 12), `sting ${id} over ${key}: ${N.noteName(n.midi)} is not in the key`);
      }
    }
  }

  // the director: every cue it can ask for exists, and the table of situations, in priority order
  const zones = Z.SEA_ZONES.filter((r) => r.severity).map((r) => r.id);
  for (const band of Object.keys(Z.BANDS)) expect(CUES[cueFor({ band }).cue], `the ${band} band has no cue: cueFor gives "${cueFor({ band }).cue}"`);
  for (const zone of zones) for (const storm of [0, 1]) expect(CUES[cueFor({ band: 'open', zone, rough: 1, storm }).cue], `rough water (${zone}${storm ? ', in a storm' : ''}) has no cue: cueFor gives "${cueFor({ band: 'open', zone, rough: 1, storm }).cue}"`);
  expect(zones.length >= 3, `only ${zones.length} rough zones found in SEA_ZONES`);
  const clear = { band: 'coastal', fog: 1, storm: 0, rain: 0, night: 0, speed: 0 };
  for (const [s, cue, intensity] of [
    [{ band: 'home', speed: 0 }, 'home', 1],
    [{ band: 'coastal', speed: MUSIC.brisk + 1 }, 'coastal', 2],
    [{ band: 'open', speed: MUSIC.fast + 1 }, 'open', 3],
    [{ band: 'open', speed: -(MUSIC.fast + 1) }, 'open', 3],
    [{ band: 'home', ashore: true, speed: 0 }, 'temperate', 1],
    [{ ...clear, band: 'home' }, 'home', 1],
    [{ ...clear, storm: MUSIC.storm - 0.01 }, 'coastal', 1],
    [{ ...clear, storm: MUSIC.storm + 0.05, rain: 0.6, fog: 0.5 }, 'storm', 1],
    [{ ...clear, storm: 1, rain: 1, fog: 0.38 }, 'storm', 3],
    [{ ...clear, band: 'open', zone: 'reach', rough: 0.6 }, 'reach', 1],
    [{ ...clear, band: 'open', zone: 'reach', rough: 1 }, 'reach', 3],
    [{ ...clear, band: 'open', zone: 'reach', rough: 1, storm: 1, rain: 1, fog: 0.38 }, 'reach-storm', 3],
    [{ ...clear, band: 'open', zone: 'rip', rough: 1, fog: 0.18 }, 'rip', 3],
    [{ ...clear, fog: 0.18 }, 'fog', 1],
    // past the edge of the chart (24.8): one cue for every band of it, its russet colour by the russet isles; weather, rough water, Sable and a port come first
    [{ ...clear, far: true }, 'far', 1],
    [{ ...clear, far: true, band: 'open', region: 'cold', speed: MUSIC.fast + 1 }, 'far', 3],
    [{ ...clear, far: true, band: 'home', russet: true, speed: MUSIC.brisk + 1 }, 'far-russet', 2],
    [{ ...clear, russet: true }, 'coastal', 1],
    [{ ...clear, far: true, fog: 0.18 }, 'fog', 1],
    [{ ...clear, far: true, storm: 1, rain: 1 }, 'storm', 3],
    [{ ...clear, far: true, band: 'open', zone: 'swell', rough: 1 }, 'swell', 3],
    [{ ...clear, far: true, russet: true, docked: true }, 'harbour', 2],
    [{ ...clear, far: true, sable: { kind: 'meet' } }, 'sable', 2],
    [{ ...clear, fog: 0.39, rain: 0.5 }, 'coastal', 1],
    [{ ...clear, fog: 0.18, ghost: true }, 'ghost', 1],
    [{ ...clear, storm: 1, ghost: true }, 'ghost', 1],
    [{ ...clear, storm: 1, docked: true }, 'harbour', 2],
    [{ ...clear, band: 'home', docked: true, homePort: true }, 'haven', 2],
    // on foot in a port: the walking arrangements, everything near the top of the way up, whatever the weather
    [{ ...clear, docked: true, town: { climb: 0 } }, 'harbour-walk', 2],
    [{ ...clear, storm: 1, docked: true, town: { climb: 0.9 } }, 'harbour-walk', 3],
    [{ ...clear, band: 'home', docked: true, homePort: true, town: { climb: 0.1 } }, 'haven-walk', 2],
    [{ ...clear, band: 'home', docked: true, homePort: true, town: null }, 'haven', 2],
    [{ ...clear, band: 'home', title: true, docked: false }, 'title', 2],
    [{ ...clear, storm: 1, ashore: true, biome: 'volcanic', climb: 0.5 }, 'volcanic', 2],
    [{ ...clear, fog: 0.18, ashore: true, biome: 'cold', climb: 1 }, 'cold', 3],
    // Sable: above every weather, and ashore for the foot race
    [{ ...clear, sable: { kind: 'meet' } }, 'sable', 2],
    [{ ...clear, sable: { kind: 'race', start: true, lead: 0 } }, 'sable-race', 1],
    [{ ...clear, storm: 1, rain: 1, sable: { kind: 'race', lead: -60 } }, 'sable-race', 3],
    [{ ...clear, band: 'open', zone: 'reach', rough: 1, sable: { kind: 'race', lead: MUSIC.sableLead + 1 } }, 'sable-race', 2],
    [{ ...clear, fog: 0.18, sable: { kind: 'fog', lead: 0 } }, 'sable-fog', 2],
    [{ ...clear, ashore: true, sable: { kind: 'pacer', start: true } }, 'sable-pacer', 1],
    [{ ...clear, ashore: true, sable: { kind: 'pacer' } }, 'sable-pacer', 2],
    [{ ...clear, sable: { kind: 'tow', start: true } }, 'sable-tow', 1],
    [{ ...clear, band: 'home', night: 1, sable: { kind: 'tow' } }, 'sable-tow', 2],
    [{ ...clear, rain: 1, fog: 0.5, sable: { kind: 'kraken' } }, 'sable-kraken', 3],
    [{ ...clear, fog: 0.18, ghost: true, sable: null }, 'ghost', 1],
    [{ ...clear, title: true, sable: { kind: 'meet' } }, 'title', 2],
  ]) {
    const got = cueFor(s);
    expect(got.cue === cue && got.intensity === intensity, `cueFor(${JSON.stringify(s)}) gives ${got.cue} at ${got.intensity}, not ${cue} at ${intensity}`);
  }
  expect(cueFor({ ...clear, rain: 0.55 }).rain && !cueFor({ ...clear, rain: 0.1 }).rain && cueFor({ ...clear, night: 1 }).night && !cueFor(clear).night, 'cueFor: rain from MUSIC.rain up and night past dusk are colours');
  // a storm can't wait: a short hold, and one bar between keys instead of two
  expect(cueFor({ ...clear, storm: 1 }).urgent && cueFor({ ...clear, band: 'open', zone: 'reach', rough: 1, storm: 1 }).urgent && !cueFor(clear).urgent, 'cueFor: a storm is urgent, plain sea is not');
  for (const [urgent, secs] of [[true, MUSIC.urgentHold], [false, MUSIC.hold]]) {
    const H = new CueHold();
    H.update(0.1, 'coastal');
    let t = 0;
    while (H.update(0.1, 'storm', urgent) !== 'storm' && t < 60) t += 0.1;
    expect(Math.abs(t + 0.1 - secs) < 0.2, `CueHold took ${(t + 0.1).toFixed(1)} s to follow ${urgent ? 'an urgent' : 'an ordinary'} cue, not ${secs}`);
  }
  expect(MUSIC.urgentHold < MUSIC.hold / 2, 'MUSIC.urgentHold should be well under MUSIC.hold');
  // every Sable moment has its version of the theme; the races and the kraken can't wait for the hold
  for (const kind of ['meet', 'race', 'fog', 'pacer', 'tow', 'kraken']) {
    const got = cueFor({ ...clear, sable: { kind } }), Q = CUES[got.cue];
    expect(Q?.theme === 'sable', `Sable's ${kind}: cueFor gives "${got.cue}", which is not a version of Sable's theme`);
    expect(!Q || got.urgent === !!Q.urgent, `Sable's ${kind}: the director's hold (urgent ${got.urgent}) disagrees with the cue "${got.cue}" (urgent ${!!Q?.urgent})`);
  }
  // the far sea's cue (24.8): in home waters' own notes, so one gives way to the other with no break; its russet colour the same tune in the same key on other
  // hands; warm strings under both, a layer more under way and at full sail; not one that slows at night
  {
    const notes = (key) => [...N.parseKey(key).scale].sort((a, b) => a - b).join();
    expect(notes(keyOf('far')) === notes(keyOf('home')) && notes(keyOf('far')) === notes(keyOf('open')), `the far cue is in ${keyOf('far')}, which hasn't home waters' notes`);
    expect(CUES['far-russet'].theme === CUES.far.theme && keyOf('far-russet') === keyOf('far') && CUES['far-russet'].layers.melody.voice !== CUES.far.layers.melody.voice, 'the russet colour should be the far sea\'s own tune, in its key, on another instrument');
    for (const id of ['far', 'far-russet']) expect(CUES[id].layers.bed.voice === 'strings' && [1, 2, 3].every((k) => Object.values(CUES[id].layers).some((L) => L.from === k)) && !CUES[id].calm && CUES[id].tempo >= CUES.open.tempo, `the ${id} cue should be strings under a tune that grows as she sails, and as quick as the open sea's`);
    expect(seaPlace(0, 0, [{ x: 0, z: 0, r: 50, biome: 'temperate', russet: true }]).russet === true && seaPlace(0, 0, [{ x: 0, z: 0, r: 50, biome: 'temperate' }]).russet === false, 'seaPlace should say when the nearest island is russet');
  }
  // on foot in a port (22.6): the port's own tune, key and hand on it, quicker, with a layer more at the top; heard as you step ashore, and slower at night
  for (const [port, hand] of [['haven', 'guitar'], ['harbour', 'squeezebox']]) {
    const A = CUES[port], B = CUES[`${port}-walk`];
    expect(B && B.theme === A.theme && keyOf(`${port}-walk`) === keyOf(port) && B.layers.melody.voice === hand && A.layers.melody.voice === hand, `${port}-walk should be the ${port} cue's tune, in its key, on the ${hand}`);
    expect(B.tempo >= A.tempo * 1.2 && B.calm && !B.plain && Object.values(B.layers).some((L) => L.from === 3) && B.layers.bed.voice === 'strings', `${port}-walk should be at a walk (a fifth quicker or more), on strings, with a layer for the top of the way up, and take the night's colour`);
    expect(cueFor({ ...clear, docked: true, homePort: port === 'haven', town: { climb: 0 } }).urgent && !cueFor({ ...clear, docked: true, homePort: port === 'haven' }).urgent, `${port}-walk should come in as you step ashore, without the hold`);
  }
  for (const id of ['sable-horn', 'sable-won', 'sable-lost']) expect(STINGS[id], `no sting "${id}" for Sable`);
  if (CUES.storm && keyOf('storm') !== keyOf('coastal')) {
    const out = run('coastal', 'storm', 2);
    expect(CUES.storm.urgent && out[0].phase === 'pivot' && out[1].cue === 'storm', `coastal to storm: expected one pivot bar, then the storm; got ${out.map((x) => `${x.cue}:${x.phase}`).join(', ')}`);
  }
  // a ghost ship's cue has no bed: it rests in silence
  const hush = new Score(2);
  hush.setCue('ghost');
  let silent = 0;
  for (let i = 0; i < 60; i++) if (!hush.nextBar(1).events.length) silent++;
  expect(CUES.ghost && !CUES.ghost.layers.bed && silent > 10, `the ghost ship's cue should rest in silence (${silent} silent bars in 60)`);

  // the Yeti (Phase 20): his scamper, eager and urgent, in the cold islands' key so it comes in over the climb's
  // with no bar of bed; a layer more with each temper (YETI.stages); above the island's cue but under a run or Sable;
  // the freed and knocked-out stings; and every sound the jukebox offers is one audio/yeti.js plays
  {
    const { YETI } = await load('config.js');
    const Y = CUES.yeti, C = Y && compileCue('yeti');
    expect(Y?.theme === 'yeti' && Y.eager && Y.urgent && Y.plain, 'the yeti cue should be his own theme (yeti), eager, urgent and plain');
    if (C) {
      const upTo = (n) => Object.values(C.layers).filter((L) => (L.from || 0) <= n).length;
      expect(upTo(1) < upTo(2) && upTo(2) < upTo(3), `the yeti cue should gain a layer with each of his tempers (${[1, 2, 3].map(upTo).join(', ')} layers at 1 to 3)`);
      if (CUES.cold) {
        expect(keyOf('cold') === C.key, `the yeti cue is in ${C.key} and the cold islands' cue in ${keyOf('cold')}: there would be a bar of bed between them`);
        const out = run('cold', 'yeti', 2);
        expect(out[0].cue === 'yeti' && out[0].phase === 'play' && out[0].layers.includes('melody'), `cold to yeti: his tune should start on the next bar; got ${out[0].cue}:${out[0].phase} with ${out[0].layers.join(', ')}`);
      }
    }
    const tempers = YETI.stages.map((st) => st.knots), most = tempers[0];
    for (let left = most; left >= 1; left--) {
      const want = 1 + tempers.reduce((s, k, i) => (left <= k ? i : s), 0), got = cueFor({ ...clear, ashore: true, biome: 'cold', climb: 1, yeti: { left } });
      expect(got.cue === 'yeti' && got.intensity === want && got.urgent, `the Yeti with ${left} knots left: cueFor gives ${got.cue} at ${got.intensity}, not yeti at ${want}`);
    }
    expect(cueFor({ ...clear, ashore: true, biome: 'cold', climb: 1, yeti: null }).cue === 'cold' && cueFor({ ...clear, yeti: { left: 3 } }).cue !== 'yeti', 'the yeti cue should play only ashore, while his fight is on');
    expect(cueFor({ ...clear, ashore: true, biome: 'cold', yeti: { left: 3 }, sable: { kind: 'pacer' } }).cue === 'sable-pacer', 'Sable\'s foot race should still come first');
    for (const id of ['yeti-freed', 'yeti-out']) expect(STINGS[id], `no sting "${id}" for the Yeti`);
    const sounds = source[join(SRC, 'audio/yeti.js')], list = sounds.match(/export const YETI_SOUNDS = \[([^\]]*)\]/)?.[1];
    const names = [...(list || '').matchAll(/'([\w-]+)'/g)].map((m) => m[1]);
    expect(names.length >= 8, 'audio/yeti.js: can\'t find YETI_SOUNDS (update this check)');
    for (const n of names) expect(sounds.includes(`case '${n}':`), `the Yeti's sound "${n}" is offered in the jukebox but audio/yeti.js doesn't play it`);
    for (const n of ['yeti-wail', 'yeti-call', 'yeti-roar', 'yeti-huff', 'snow-whoosh', 'snow-splat', 'rope-whip']) expect(names.includes(n), `the Yeti has no "${n}" sound (Phase 20.4)`);
  }

  // under the keel (Phase 23.4): a dive has the `under` cue, its own theme, eager (a dive is a minute or two), urgent and
  // plain; a layer more past each of MUSIC.depthLevels, kept until MUSIC.depthSlack back above the mark so a sea floor
  // along one doesn't flick a layer on and off; whatever is going on up top, and only under water. Its sounds: every one
  // the jukebox offers is played by audio/dive.js, on the dive's own bus past the muffle; dive-play.js plays only those,
  // and has one for each of its moments; the sea and the on-foot sounds each go through a filter
  {
    const { diveLevel } = await load('music-cues.js');
    const U = CUES.under, C = U && compileCue('under'), [two, three] = MUSIC.depthLevels || [], slack = MUSIC.depthSlack;
    expect(U?.theme === 'fathom' && U.eager && U.urgent && U.plain, 'the under cue should be its own theme (fathom), eager, urgent and plain');
    expect(two > 0 && three > two && slack > 0 && slack < three - two && slack < two, `MUSIC.depthLevels (${MUSIC.depthLevels}) should be two depths, the second deeper, and depthSlack (${slack}) less than the gap between them`);
    expect(Object.values(CUES).filter((K) => K.theme === 'fathom').length === 1, 'the theme "fathom" should be the dive\'s alone');
    if (C) {
      const upTo = (n) => Object.values(C.layers).filter((L) => (L.from || 0) <= n).length;
      expect(upTo(0) === 1 && upTo(0) < upTo(1) && upTo(1) < upTo(2) && upTo(2) < upTo(3), `the under cue should gain a layer the deeper you are (${[0, 1, 2, 3].map(upTo).join(', ')} layers at 0 to 3)`);
      expect(C.layers.melody?.from === 1 && !C.layers.melody.steps, 'the under cue should have its tune from the shallows');
      const pulse = Object.values(C.layers).filter((L) => L.from <= 1 && L.steps && L.steps.filter((n) => n.what !== '.' && n.what !== '-').length >= C.steps / 2);
      expect(pulse.length >= 1, 'the under cue should have a pulse from the shallows: a pattern that sounds on at least half its steps');
      expect(U.tempo >= 88, `the under cue's tempo is ${U.tempo}: calm, but not sleepy`);
      expect(N.keyShift(C.key) === 0, `the under cue is in ${C.key}: it should share home waters' notes, so the dive's chimes sit in it`);
    }
    const at = (depth, was) => cueFor({ ...clear, ashore: true, biome: 'temperate', climb: 0, dive: { depth, was } });
    for (const [depth, want] of [[0, 1], [two - 0.1, 1], [two, 2], [three - 0.1, 2], [three, 3], [35, 3]]) {
      const got = at(depth, 0);
      expect(got.cue === 'under' && got.intensity === want && got.urgent, `${depth} m down: cueFor gives ${got.cue} at ${got.intensity}, not under at ${want}`);
    }
    expect(at(two - slack, 2).intensity === 2 && at(two - slack - 0.1, 2).intensity === 1 && at(three - slack, 3).intensity === 3 && at(three - slack - 0.1, 3).intensity === 2 && at(two - slack, 3).intensity === 2 && at(1, 3).intensity === 1,
      'a layer of the under cue should be kept until depthSlack above its mark, and no further');
    for (const mark of [two, three]) {
      // a walk along a sea floor that lies on a mark, rising and falling half the slack
      let was = 0, flips = 0, last = 0;
      for (let i = 0; i < 600; i++) { was = diveLevel(mark - slack * 0.45 + Math.sin(i * 0.37) * slack * 0.5, was); if (last && was !== last) flips++; last = was; }
      expect(flips <= 1, `walking a sea floor along ${mark} m changed the under cue's layers ${flips} times`);
    }
    const busy = { ...clear, ashore: true, biome: 'cold', dive: { depth: 12, was: 0 }, sable: { kind: 'meet' }, storm: 0.9, zone: 'rip', night: 1, rain: 1 };
    expect(cueFor(busy).cue === 'under' && !compileCue('under', { rain: true, night: true }).rain, 'under water the cue should be under whatever goes on up top, with no colour for the rain or the night');
    expect(cueFor({ ...clear, ashore: true, biome: 'temperate', dive: null }).cue === 'temperate' && cueFor({ ...clear, dive: { depth: 12 } }).cue !== 'under', 'the under cue should play only on a dive');
    expect(cueFor({ ...clear, title: true, dive: { depth: 5 }, ashore: true }).cue === 'title', 'the title\'s cue should still come first');
    const sounds = source[join(SRC, 'audio/dive.js')], list = sounds.match(/export const DIVE_SOUNDS = \[([^\]]*)\]/)?.[1];
    const names = (list || '').match(/[\w-]+/g) || [];
    expect(names.length >= 8, 'audio/dive.js: can\'t find DIVE_SOUNDS (update this check)');
    for (const n of names) expect(sounds.includes(`case '${n}':`), `the dive's sound "${n}" is offered in the jukebox but audio/dive.js doesn't play it`);
    for (const n of ['dive-in', 'dive-breath', 'dive-hose', 'dive-bell', 'dive-low', 'dive-out', 'dive-haul']) expect(names.includes(n), `a dive has no "${n}" sound (Phase 23.4)`);
    expect(!/this\.noise\(|this\.sfx\b(?!\))/.test(sounds) && [...sounds.matchAll(/this\.tone\([^\n]*/g)].every((m) => m[0].includes('dest: this.wet')), 'audio/dive.js: a dive\'s sounds should all go to its own bus (this.wet), past the muffle');
    expect(/filter\(this\.amb\)/.test(sounds) && /filter\(this\.sfx\)/.test(sounds) && /this\.buildDive\(\)/.test(source[join(SRC, 'audio.js')]) && /this\.updateDive\(dt, t\)/.test(source[join(SRC, 'audio.js')]), 'under water the sea\'s bus and the on-foot sounds\' should each go through a filter (audio/dive.js, built and stepped by audio.js)');
    const play = source[join(SRC, 'ashore/dive-play.js')], played = [...play.matchAll(/audio\.play\('([\w-]+)'/g)].map((m) => m[1]);
    for (const n of played) expect(names.includes(n), `dive-play.js plays "${n}", which is not one of the dive's sounds`);
    for (const n of names.filter((k) => k !== 'dive-breath')) expect(played.includes(n), `dive-play.js never plays "${n}" (the breath is the sound system's own)`);
    expect(/audio\.setDive\(null\)/.test(play) && /audio\.setDive\(\{ depth/.test(play) && /musicMoment\(\)/.test(play) && /dive: this\.diving\.musicMoment\(\)/.test(source[join(SRC, 'ashore/ashore.js')]), 'dive-play.js should say how the dive stands (audio.setDive, and null on leaving) and hand the director its depth (musicMoment, by ashore.js)');
    expect(/DIVE_SOUNDS/.test(source[join(SRC, 'music/jukebox.js')]), 'the jukebox should offer the dive\'s sounds');
  }

  // a festival (Phase 28.5): one tune for every town, its own and quicker than any port's, in the key of the walking cues so it
  // comes in over them with no bar of bed; eager (the dancers never stop) and so long enough to wear well; warm strings, a
  // squeezebox, a fiddle and a hand drum; a layer more within each of MUSIC.ringLevels of the ring after dark, on Low too, and only the
  // first by day; a layer kept until MUSIC.ringSlack back past its mark. Its sounds: every one the jukebox offers is played by audio/festival.js
  {
    const { festivalLevel } = await load('music-cues.js');
    const F = CUES.festival, C = F && compileCue('festival'), [two, three] = MUSIC.ringLevels || [], slack = MUSIC.ringSlack;
    expect(F?.theme === 'quayside' && F.eager && F.urgent && F.plain, 'the festival cue should be its own theme (quayside), eager, urgent and plain (rain doesn\'t stop it, and the night would take its drums)');
    expect(Object.values(CUES).filter((K) => K.theme === 'quayside').length === 1, 'the theme "quayside" should be the festival\'s alone');
    expect(three > 0 && two > three && slack > 0 && slack < two - three && slack < three, `MUSIC.ringLevels (${MUSIC.ringLevels}) should be two distances, the second nearer, and ringSlack (${slack}) less than the gap between them`);
    if (C) {
      for (const low of [false, true]) {
        const upTo = (n) => Object.entries(C.layers).filter(([id, L]) => L.from <= n && !(low && EXTRAS.includes(id))).length;
        expect(upTo(0) === 1 && [1, 2, 3].every((n) => upTo(n - 1) < upTo(n)), `the festival cue should gain a layer the nearer you are${low ? ', on Low too' : ''} (${[0, 1, 2, 3].map(upTo).join(', ')} layers at 0 to 3)`);
      }
      const has = (voice, by) => Object.values(C.layers).some((L) => L.from <= by && (L.voice === voice || L.steps?.some((n) => DRUMS[n.what] === voice)));
      expect(has('strings', 0) && has('squeezebox', 1) && has('fiddle', 2) && has('framedrum', 2) && has('clap', 3) && !has('framedrum', 1), 'the festival should be a squeezebox over warm strings, then a fiddle and a hand drum, and clapping at the ring');
      expect(['haven', 'harbour', 'haven-walk', 'harbour-walk'].every((id) => F.tempo >= CUES[id].tempo * 1.25), `the festival's tempo is ${F.tempo}: a quick dance, well over any port's own cue`);
      const secs = C.form.reduce((n, id) => n + C.phrases[id].tune.length, 0) * C.barSec;
      expect(secs >= 70, `the festival's tune comes round every ${secs.toFixed(0)} s, and it never rests: too short for an evening of it`);
      for (const id of ['haven-walk', 'harbour-walk']) for (const [a, b] of [[id, 'festival'], ['festival', id]]) {
        const out = run(a, b, 2);
        expect(out[0].cue === b, `${a} to ${b}: the new cue should start on the next bar, not "${out[0].cue}:${out[0].phase}"`);
      }
      const dance = run('haven-walk', 'festival', 1)[0];
      expect(dance.phase === 'play' && dance.layers.includes('melody'), 'the festival should go straight into its tune');
    }
    const at = (fest, more = {}) => cueFor({ ...clear, docked: true, town: { climb: 0, fest }, ...more });
    for (const homePort of [true, false]) for (const [ring, want] of [[0, 3], [three, 3], [three + 0.1, 2], [two, 2], [two + 0.1, 1], [80, 1], [undefined, 1], [null, 1]]) {
      const got = at({ dark: true, ring, was: 0 }, { homePort });
      expect(got.cue === 'festival' && got.intensity === want && got.urgent, `${ring} m from the ring after dark: cueFor gives ${got.cue} at ${got.intensity}, not festival at ${want}`);
      const day = at({ dark: false, ring, was: 3 }, { homePort });
      expect(day.cue === 'festival' && day.intensity === 1, `${ring} m from the ring by day: cueFor gives ${day.cue} at ${day.intensity}, not festival at 1`);
    }
    expect(at({ dark: true, ring: 80 }, { town: { climb: 1, fest: { dark: true, ring: 80 } } }).intensity === 1, 'the way up to the bench should make no difference on a festival: it is the ring that counts');
    const L = (ring, was) => festivalLevel({ dark: true, ring, was });
    expect(L(three + slack, 3) === 3 && L(three + slack + 0.1, 3) === 2 && L(two + slack, 2) === 2 && L(two + slack + 0.1, 2) === 1 && L(two + slack, 3) === 2 && L(80, 3) === 1 && L(0, 1) === 3,
      'a layer of the festival should be kept until ringSlack past its mark, and no further');
    for (const mark of [two, three]) {
      let was = 0, last = 0, flips = 0;
      for (let i = 0; i < 600; i++) { was = L(mark + slack * 0.45 + Math.sin(i * 0.37) * slack * 0.5, was); if (last && was !== last) flips++; last = was; }
      expect(flips <= 1, `standing about ${mark} m from the ring changed the festival's layers ${flips} times`);
    }
    expect(at(null).cue === 'harbour-walk' && at(undefined, { homePort: true }).cue === 'haven-walk' && at(null, { town: null }).cue === 'harbour', 'with no festival on, a port should have its own cue');
    expect(at({ dark: true, ring: 0 }, { storm: 1, rain: 1, fog: 0.18, night: 1 }).cue === 'festival' && at({ dark: true, ring: 0 }, { docked: false }).cue !== 'festival', 'the festival should play whatever the weather, and only in port');
    expect(at({ dark: true, ring: 0 }, { title: true }).cue === 'title', 'the title\'s cue should still come before a festival');
    const sounds = source[join(SRC, 'audio/festival.js')] || '', names = (sounds.match(/export const FESTIVAL_SOUNDS = \[([^\]]*)\]/)?.[1] || '').match(/[\w-]+/g) || [];
    for (const n of ['fest-cheer', 'fest-clap', 'ring-throw', 'ring-on', 'ring-miss', 'cups-slide', 'cups-right', 'cups-wrong', 'dash-lantern', 'fest-win']) expect(names.includes(n), `a festival has no "${n}" sound (Phase 28.5)`);
    for (const n of names) expect(sounds.includes(`case '${n}':`), `the festival's sound "${n}" is offered in the jukebox but audio/festival.js doesn't play it`);
    for (const [, v] of sounds.matchAll(/note\('(\w+)'/g)) expect(VOICES[v], `audio/festival.js plays "${v}", which is no instrument`);
    expect(/this\.playFestival\(name, opts, t, shift\)/.test(source[join(SRC, 'audio.js')]) && /\.\.\.FESTIVAL_SOUNDS\]/.test(source[join(SRC, 'music/jukebox.js')]), 'audio.js should ask audio/festival.js for a sound, and the jukebox offer them');
  }

  // The islands. Every biome that can be walked has a theme of its own ashore and
  // colours the sea near it (the band's tune and key, in other instruments); every
  // landmark in the world has a theme at sea that opens on grandfather's first bar,
  // under the weather and over the band; ashore the music grows with the climb.
  const biomes = [...ASHORE_BIOMES];
  const landmarks = [...new Set([...source[join(SRC, 'world.js')].matchAll(/landmark: '(\w+)'/g)].map((m) => m[1]))];
  expect(landmarks.length >= 5, `only ${landmarks.length} landmarks found in world.js`);
  const soundOf = (name) => JSON.stringify(Object.values(CUES[name].layers).map((L) => [L.voice, L.pattern, L.shift]));
  const own = new Map();
  const itsOwn = (what, theme) => { expect(!own.has(theme), `${what} has the same theme ("${theme}") as ${own.get(theme)}`); own.set(theme, what); };
  for (const biome of biomes) {
    const got = cueFor({ ...clear, ashore: true, biome, climb: 0 });
    expect(got.cue === biome && CUES[biome] && got.urgent, `ashore on a ${biome} island: cueFor gives "${got.cue}", urgent ${got.urgent}; it should be the cue "${biome}", without the long hold`);
    if (CUES[biome]) itsOwn(`the ${biome} biome`, CUES[biome].theme);
    for (const band of ['coastal', 'open']) {
      const sea = cueFor({ ...clear, band, region: biome }).cue;
      expect(CUES[sea] && CUES[sea].theme === CUES[band].theme && keyOf(sea) === keyOf(band), `the ${band} sea near a ${biome} island ("${sea}") should be the ${band} cue's tune in its key, so the change is a crossfade`);
      if (CUES[sea] && biome !== 'temperate') expect(sea !== band && soundOf(sea) !== soundOf(band), `the ${band} sea near a ${biome} island sounds the same as anywhere else`);
    }
    expect(cueFor({ ...clear, band: 'home', region: biome }).cue === 'home', `home waters should keep their own cue with a ${biome} island near`);
  }
  for (const id of landmarks) {
    const sea = cueFor({ ...clear, landmark: id, near: 1 }), Q = CUES[sea.cue];
    expect(Q && sea.cue.endsWith('-sea') && sea.intensity === 3, `the landmark "${id}" from the sea: cueFor gives "${sea.cue}" at ${sea.intensity}`);
    if (!Q) continue;
    itsOwn(`the landmark "${id}"`, Q.theme);
    const T = THEMES[Q.theme], K = N.parseKey(T.key), first = N.parseTune(T.phrases[Q.form[0]].tune, T.steps)[0].slice(0, 4);
    expect(first.map((n) => K.scale.indexOf(n.midi % 12)).join() === '0,1,2,4' && first.every((n, i) => !i || n.midi > first[i - 1].midi), `theme ${Q.theme}: it should open on the first bar of grandfather's tune (up the first, second, third and fifth notes of its key)`);
    expect(cueFor({ ...clear, landmark: id, near: 0.05 }).intensity === 1 && cueFor({ ...clear, landmark: id, near: (MUSIC.nearLevels[0] + MUSIC.nearLevels[1]) / 2 }).intensity === 2, `the landmark "${id}" from the sea: more should play the nearer she sails`);
    expect(cueFor({ ...clear, landmark: id, near: 1, fog: 0.18 }).cue === 'fog' && cueFor({ ...clear, landmark: id, near: 1, storm: 1 }).cue === 'storm' && cueFor({ ...clear, band: 'open', zone: 'reach', rough: 1, landmark: id, near: 1 }).cue === 'reach' && cueFor({ ...clear, band: 'home', landmark: id, near: 1 }).cue === sea.cue,
      `the landmark "${id}" from the sea should give way to fog, a storm and rough water, and to nothing else at sea`);
    const name = sea.cue.slice(0, -4), ashore = cueFor({ ...clear, ashore: true, biome: 'rocky', landmark: id, climb: 1 });
    expect(ashore.cue === (CUES[name] ? name : 'rocky') && ashore.intensity === 3, `ashore on the landmark "${id}": cueFor gives "${ashore.cue}" at ${ashore.intensity}; expected ${CUES[name] ? `its own cue "${name}"` : 'its biome\'s, until it has one'} at 3`);
    if (CUES[name]) expect(CUES[name].theme === Q.theme, `the landmark "${id}" plays "${CUES[name].theme}" ashore but "${Q.theme}" from the sea`);
  }
  for (const id of ['grove', 'arch']) expect(cueFor({ ...clear, ashore: true, biome: 'cold', landmark: id }).cue !== 'cold', `the landmark "${id}" has no cue of its own ashore`);
  // ashore, the climb: the tune on the beach, more on the way up, everything at the top
  const ashoreCues = [...new Set([...biomes, ...landmarks.map((id) => cueFor({ ...clear, ashore: true, landmark: id, biome: 'rocky' }).cue)])].filter((c) => CUES[c]);
  for (const name of ashoreCues) {
    const L = CUES[name].layers, upTo = (n) => Object.keys(L).filter((id) => (L[id].from || 0) <= n).length;
    expect(L.bed && (L.bed.from || 0) === 0 && L.melody?.from === 1, `cue ${name}: ashore a cue needs a bed that is always there and a tune from the beach up`);
    expect(upTo(0) === 1 && upTo(1) < upTo(2) && upTo(2) < upTo(3), `cue ${name}: it should add a layer on the way up and another at the top (${[0, 1, 2, 3].map(upTo).join(', ')} layers at intensity 0 to 3)`);
  }
  const [two, three] = MUSIC.climbLevels;
  for (const [climb, want] of [[0, 1], [two - 0.01, 1], [two, 2], [three - 0.01, 2], [three, 3], [1, 3]]) {
    const got = cueFor({ ...clear, ashore: true, biome: 'tropical', climb }).intensity;
    expect(got === want, `ashore ${climb} of the way up: intensity ${got}, not ${want}`);
  }
  expect(cueFor({ ...clear, ashore: true, biome: 'rocky', landmark: 'arch', climb: 0.5, cave: true }).intensity === 0, 'in the storm cave the music should drop to its bed alone');
  const aboard = cueFor({ ...clear, ashore: true, wreck: true, biome: null, climb: 1 });
  expect(aboard.cue === 'wreck' && aboard.intensity === 1 && CUES.wreck?.theme === 'tidewake' && new Set(Object.values(CUES.wreck.layers).map((L) => L.voice)).size === 1, `aboard the wreck: cueFor gives "${aboard.cue}" at ${aboard.intensity}; it should be grandfather's tune on one instrument`);
  // where the boat is among the islands (seaPlace), in a toy sea
  const isles = [{ x: 0, z: 0, r: 100, biome: 'rocky' }, { x: 3000, z: 0, r: 200, biome: 'cold', landmark: 'frost' }, { x: 0, z: 300, r: 50, isReef: true, biome: 'volcanic' }];
  const shore = 100 + MUSIC.islandNear, sight = 3000 - 200 - MUSIC.landmarkNear;
  expect(seaPlace(0, shore - 1, isles).region === 'rocky' && seaPlace(0, shore + 1, isles).region === 'temperate', 'seaPlace: an island should colour the sea to MUSIC.islandNear from its shore, and a reef not at all');
  expect(seaPlace(-2000, -0.8 * WORLD_HALF, isles).region === 'cold' && seaPlace(-2000, 0.8 * WORLD_HALF, isles).region === 'tropical', 'seaPlace: far from any island the far north is cold and the far south tropical');
  const off = seaPlace(sight - 1, 0, isles), close = seaPlace(2800, 0, isles), on = seaPlace(sight + 1, 0, isles);
  expect(off.landmark === null && on.landmark === 'frost' && on.near < 0.01 && close.near === 1 && close.region === 'cold', `seaPlace: a landmark should be heard from MUSIC.landmarkNear off its shore (near 0) to the shore itself (near 1); got ${JSON.stringify([off, on, close])}`);
  // ten minutes back and forth across each of those edges
  const edges = [];
  for (const [what, at] of [
    ['an island\'s colour', (d) => seaPlace(shore + d, 0, isles)],
    ['a landmark\'s theme', (d) => seaPlace(sight - d, 0, isles)],
    ['the cold north', (d) => seaPlace(-2000, -0.55 * WORLD_HALF + d, isles)],
  ]) {
    const H = new CueHold(), step = 0.1, len = 37.5, n = Math.round(600 / len);
    let flips = 0, moves = 0, lastWant = null, lastCue = null;
    for (let t = 0; t < 600; t += step) {
      const want = cueFor({ ...clear, ...at(300 * Math.sin((Math.PI * t) / len) + 25 * Math.sin(t * 5.65)) }).cue, cue = H.update(step, want);
      if (lastWant && want !== lastWant) flips++;
      if (lastCue && cue !== lastCue) moves++;
      lastWant = want; lastCue = cue;
    }
    expect(flips > n, `the sail across the edge of ${what} only crossed it ${flips} times in ${n} legs: it isn't testing the hold`);
    expect(moves <= n && moves >= n - 2, `the music changed ${moves} times in ${n} crossings of the edge of ${what} (what it wanted flipped ${flips} times)`);
    edges.push(moves);
  }

  // ten minutes back and forth across the edge of home waters, yawing as she goes
  let edge = 0;
  while (Z.bandAt(edge, 0) === 'home' && edge < 1e5) edge += 5;
  const hold = new CueHold(), dt = 0.1, leg = 37.5;
  let raw = 0, changes = 0, lastBand = null, lastCue = null;
  for (let t = 0; t < 600; t += dt) {
    const band = Z.bandAt(edge + 300 * Math.sin((Math.PI * t) / leg) + 25 * Math.sin(t * 5.65), 0);
    const cue = hold.update(dt, cueFor({ band }).cue);
    if (lastBand && band !== lastBand) raw++;
    if (lastCue && cue !== lastCue) changes++;
    lastBand = band; lastCue = cue;
  }
  const legs = Math.round(600 / leg);
  expect(raw > legs, `the band-edge sail only crossed the edge ${raw} times in ${legs} legs: it isn't testing the hold`);
  expect(changes <= legs, `the music changed ${changes} times in ${legs} crossings of the home waters' edge (the band itself flipped ${raw} times)`);
  expect(changes >= legs - 2, `the music only changed ${changes} times in ${legs} crossings: it should follow the boat across`);
  const quick = new CueHold();
  quick.update(0.1, 'home');
  expect(quick.update(0.1, null) === null && quick.update(0.1, 'open') === 'open', 'CueHold: silence (going ashore) and the first cue after it are taken at once');

  return { errors, note: `${Object.keys(THEMES).length} themes, ${Object.keys(CUES).length} cues, ${coloured} more in the rain or at night, ${lit} under the northern lights, ${bars} bars played on paper, ${Object.keys(STINGS).length} stings in every key (${stung} notes); ${biomes.length} biomes and ${landmarks.length} landmarks with themes of their own, ${ashoreCues.length} cues that follow the climb; ${changes} changes of cue in ${legs} crossings of a band's edge, where the band flipped ${raw} times, and ${edges.join(', ')} across an island's, a landmark's and the north's` };
}
