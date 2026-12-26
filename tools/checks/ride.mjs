// How a boat rides the wave set (WAVE_DEFS in config.js): pitch and bow slams
// by the same sums as boat/rig.js (animate) and game.js (checkBowSlam), at
// 9 m/s on eight headings, in clear weather and in a storm (their `wave` and
// `swell` from weather.js). A retuned sea should stay inside these limits, so
// that sailing feels about the same and storms cost about as much hull.
// Each is sailed twice: out in plain sea, far from any zone (sea-zones.js),
// and across home waters from one side to the other, where the sea is calmer.
// Then through the worst of each rough zone under a clear sky, where the
// swell's floor should make a sea of its own, and the roughest in a storm.
// No rogue wave is out in any of those, so they stay as they were; one is then
// met in the Reach, bow-on and on the beam.
import { load } from './lib/source.mjs';

export default async function ride() {
  const errors = [];
  const { updateWaves, waveHeight, setSeaOrigin, setRogueWave, rogueHeight, waveUniforms } = await load('waves.js');
  const { SEA_ZONES, seaAt, swellAt } = await load('sea-zones.js');
  setRogueWave(); // none, for everything up to the rogue wave's own case
  const damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
  let origin = [1e5, 0], plain = true; // where on the map a run's (0, 0) is, and whether that is plain sea
  const sea = {};
  const place = (x, z, isPlain = false) => { origin = [x, z]; plain = isPlain; setSeaOrigin(x, z); };
  const sail = (wave, swell, heading, seconds, start = 0) => {
    const dt = 1 / 60, fx = Math.sin(heading), fz = Math.cos(heading);
    let x = -fx * start, z = -fz * start, t = 0, pitch = 0, last = 0, wait = 0, slams = 0, sum = 0, n = 0, crest = -Infinity;
    for (let i = 0; i < seconds * 60; i++) {
      t += dt;
      updateWaves(t * 0.6, wave, swell); // game.js runs the sea at 0.6 of real time
      x += fx * 9 * dt; z += fz * 9 * dt;
      const bow = waveHeight(x + fx * 3, z + fz * 3), stern = waveHeight(x - fx * 3, z - fz * 3);
      pitch = damp(pitch, -Math.atan2(bow - stern, 6) * 0.8, 5, dt);
      const rate = (pitch - last) / dt;
      last = pitch; wait -= dt;
      // (game.js only counts a slam where the swell is heavy enough: the weather's, times the zone's)
      if (wait <= 0 && pitch > 0.08 && rate > 0.11 && (plain || swellAt(seaAt(x + origin[0], z + origin[1], sea), swell) >= 0.4)) { wait = 3.5; slams++; }
      if (i > 120) { sum += pitch * pitch; n++; crest = Math.max(crest, (bow + stern) / 2); }
    }
    return { pitch: (Math.sqrt(sum / n) * 180) / Math.PI, slams: slams / (seconds / 60), crest };
  };
  // `start`: 0 = from the origin (of plain sea), or this far short of it, so the run crosses a zone's middle
  const over = (wave, swell, seconds = 240, start = 0) => {
    const runs = Array.from({ length: 8 }, (_, h) => sail(wave, swell, (h / 8) * Math.PI * 2, seconds, start));
    const mean = (k) => runs.reduce((a, r) => a + r[k], 0) / runs.length;
    return { pitch: mean('pitch'), slams: mean('slams'), crest: Math.max(...runs.map((r) => r.crest)) };
  };
  place(1e5, 0, true); // plain sea: today's numbers
  const clear = over(0.35, 0), storm = over(1.7, 1);
  place(0, 0);          // home waters: 220 s at 9 m/s is its full width, edge to edge
  const reach = SEA_ZONES[0].outer - 10;
  const homeClear = over(0.35, 0, (reach * 2) / 9, reach), homeStorm = over(1.7, 1, (reach * 2) / 9, reach);
  // rough water: 40 s through the worst of each zone on the same eight headings, under a clear sky, and the Reach in a storm
  const rough = {};
  for (const R of SEA_ZONES.filter((r) => r.severity)) {
    place(...(R.edge ? [300, R.inner + 150] : [R.x + (R.inner + R.outer) / 2, R.z]));
    rough[R.id] = over(0.35, 0, 40, 180);
    if (R.severity === 3) rough.storm = over(1.7, 1, 40, 180);
  }
  // a rogue wave (rogue.js) in the worst of the Reach under a clear sky, at 9 m/s: met
  // bow-on the boat climbs it and pitches hard; taken on the beam it rolls her instead.
  // The same 12 s are sailed without one, to see what the wave alone adds.
  const { ROGUE } = await load('config.js');
  const { launchRogue, stepRogue } = await load('rogue.js');
  const reachZ = SEA_ZONES.find((r) => r.severity === 3);
  const meet = (rel) => {
    place(reachZ.x + (reachZ.inner + reachZ.outer) / 2, reachZ.z);
    const dt = 1 / 60, boat = { x: 0, z: 0, heading: 0, vx: 0, vz: 9 };
    const out = { pitch: 0, roll: 0, lift: 0, calmPitch: 0, calmRoll: 0 };
    for (const withWave of [false, true]) {
      const Wv = withWave ? launchRogue({ ...boat, x: origin[0], z: origin[1] }, () => 0.5, 3, rel) : null;
      let z = 0, pitch = 0, roll = 0;
      for (let i = 0; i < 12 * 60; i++) {
        updateWaves(i * dt * 0.6, 0.35, 0);
        z += 9 * dt;
        if (Wv) { stepRogue(Wv, dt, { x: origin[0], z: origin[1] + z, vx: 0, vz: 9 }); setRogueWave(Wv.x, Wv.z, Wv.dx, Wv.dz, Wv.h); }
        // the same sums as boat/rig.js (animate): starboard is -x when the bow points along +z
        const bow = waveHeight(0, z + 3), stern = waveHeight(0, z - 3), port = waveHeight(1.4, z), star = waveHeight(-1.4, z);
        pitch = damp(pitch, -Math.atan2(bow - stern, 6) * 0.8, 5, dt);
        roll = damp(roll, Math.atan2(port - star, 2.8) * 0.7, 5, dt);
        const key = withWave ? ['pitch', 'roll'] : ['calmPitch', 'calmRoll'];
        out[key[0]] = Math.max(out[key[0]], Math.abs(pitch)); out[key[1]] = Math.max(out[key[1]], Math.abs(roll));
        if (Wv) out.lift = Math.max(out.lift, rogueHeight(origin[0], origin[1] + z));
      }
      setRogueWave();
    }
    for (const k of ['pitch', 'roll', 'calmPitch', 'calmRoll']) out[k] = (out[k] * 180) / Math.PI;
    return out;
  };
  const bowOn = meet(0), beamOn = meet(Math.PI / 2);
  // the fishing boats moored at the ports (sea-town.js at a size of 1.25, Saffron Reach's
  // jetty at 1.7), laid along the waves by rideWaves: how far the sea comes over their
  // bottom boards at the worst moment, out in plain sea (no port is in rough water)
  const { rideWaves } = await load('waves.js');
  const { MOORED } = await load('config.js');
  const [bw, by, bl] = MOORED.boards, R = {};
  const aboard = (size, wave, swell) => {
    let worst = -Infinity;
    for (let k = 0; k < 40; k++) {
      const x = ((k * 977.3) % 4000) - 2000, z = ((k * 613.7) % 4000) - 2000, yaw = k * 1.3;
      const fx = Math.sin(yaw), fz = Math.cos(yaw);
      for (let t = 0; t < 120; t += 0.25) {
        updateWaves(t * 0.6, wave, swell);
        rideWaves(x, z, yaw, MOORED.len * size, MOORED.beam * size, R);
        const y = R.y - MOORED.sink * size;
        // a point on the boards, `a` along the boat and `c` across it: where it is and how high (small angles)
        for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) {
          const a = (i / 4) * bl * size, c = (j / 2) * bw * size;
          const h = y + by * size - Math.tan(R.pitch) * a + Math.tan(R.roll) * c;
          worst = Math.max(worst, waveHeight(x + fx * a + fz * c, z + fz * a - fx * c) - h);
        }
      }
    }
    return worst;
  };
  place(1e5, 0, true);
  const moored = {};
  for (const [where, size] of [['town', 1.25], ['jetty', 1.7]]) {
    for (const [w, wave, swell, most] of [['clear', 0.35, 0, 0], ['rain', 0.75, 0.35, 0], ['storm', 1.7, 1, 0.15]]) {
      const v = (moored[`${where}, ${w}`] = aboard(size, wave, swell));
      if (!(v < most)) errors.push(`a fishing boat moored at a ${where} in ${w === 'clear' ? 'clear weather' : w === 'rain' ? 'the rain' : 'a storm'}: the sea comes ${v.toFixed(2)} m over its bottom boards (${most ? `at most ${most} m in a passing crest` : 'it should stay under them'}; MOORED in config.js)`);
    }
  }
  setSeaOrigin(0, 0);
  const want = (label, v, lo, hi, unit) => { if (!(v >= lo && v <= hi)) errors.push(`${label} is ${v.toFixed(2)}${unit}, outside ${lo}-${hi}${unit}`); };
  if (waveUniforms.uRogueH.value !== 0) errors.push('a rogue wave was left standing after the ride');
  want('a rogue wave met bow-on: the steepest pitch', bowOn.pitch, 14, 30, '°');
  want('a rogue wave met bow-on: how high it lifts the boat', bowOn.lift, ROGUE.height * 0.9, ROGUE.height * 1.001, ' m');
  want('a rogue wave taken on the beam: the steepest roll', beamOn.roll, 10, 32, '°');
  if (!(bowOn.pitch > bowOn.calmPitch * 1.4 && beamOn.roll > beamOn.calmRoll * 1.6)) errors.push(`a rogue wave should throw the boat about more than the Reach's own sea does (pitch ${bowOn.pitch.toFixed(1)}° against ${bowOn.calmPitch.toFixed(1)}°, roll ${beamOn.roll.toFixed(1)}° against ${beamOn.calmRoll.toFixed(1)}°)`);
  if (!(beamOn.roll > bowOn.roll * 1.5 && bowOn.pitch > beamOn.pitch)) errors.push('met bow-on a rogue wave should pitch the boat, taken on the beam it should roll her');
  want('clear weather: the pitch (rms)', clear.pitch, 0.8, 2, '°');
  want('clear weather: the tallest crest', clear.crest, 0.5, 1.5, ' m');
  want('a storm: the pitch (rms)', storm.pitch, 5, 9, '°');
  want('a storm: bow slams a minute', storm.slams, 5, 11, '');
  want('a storm: the tallest crest', storm.crest, 6, 12, ' m');
  want('home waters, clear weather: the pitch (rms)', homeClear.pitch, 0.4, 1, '°');
  want('home waters, clear weather: the tallest crest', homeClear.crest, 0.25, 0.75, ' m');
  want('home waters, a storm: the pitch (rms)', homeStorm.pitch, 2.5, 4.5, '°');
  want('home waters, a storm: bow slams a minute', homeStorm.slams, 0, 5, '');
  want('home waters, a storm: the tallest crest', homeStorm.crest, 3, 6, ' m');
  if (!(homeStorm.pitch < storm.pitch * 0.6 && homeStorm.slams < storm.slams * 0.6)) errors.push('a storm should be much easier to ride in home waters than outside');
  // rough water under a clear sky: a real sea in each zone, worse with severity, and slams from the Rip up
  const limits = { reach: [3, 5.5, 1.5, 5, 4.5, 8], rip: [2.4, 4.5, 1, 4.5, 3, 6], swell: [1.5, 3, 0, 2, 2, 4] };
  for (const [id, [p0, p1, s0, s1, c0, c1]] of Object.entries(limits)) {
    const r = rough[id];
    if (!r) { errors.push(`no rough zone "${id}" to ride (update this check)`); continue; }
    want(`${id}, clear weather: the pitch (rms)`, r.pitch, p0, p1, '°');
    want(`${id}, clear weather: bow slams a minute`, r.slams, s0, s1, '');
    want(`${id}, clear weather: the tallest crest`, r.crest, c0, c1, ' m');
  }
  if (rough.reach && rough.rip && rough.swell && !(rough.reach.pitch > rough.rip.pitch && rough.rip.pitch > rough.swell.pitch && rough.swell.pitch > clear.pitch * 1.5)) errors.push('rough water should ride harder with each severity, and all of it harder than plain sea');
  if (rough.storm && !(rough.storm.pitch > storm.pitch && rough.storm.slams > storm.slams)) errors.push('a storm in the roughest zone should be the worst water there is');
  const told = (r) => `pitch ${r.pitch.toFixed(1)}°, ${r.slams.toFixed(1)} bow slams a minute, crests to ${r.crest.toFixed(1)} m`;
  const roughTold = Object.entries(rough).map(([id, r]) => `${id === 'storm' ? 'the roughest in a storm' : id}: ${told(r)}`).join('; ');
  return { errors, note: `clear: pitch ${clear.pitch.toFixed(1)}°, crests to ${clear.crest.toFixed(1)} m; storm: ${told(storm)}; home waters, clear: pitch ${homeClear.pitch.toFixed(1)}°, crests to ${homeClear.crest.toFixed(1)} m; home waters, storm: ${told(homeStorm)}; rough water, clear: ${roughTold}; a rogue wave in the Reach: bow-on it lifts the boat ${bowOn.lift.toFixed(1)} m and pitches her ${bowOn.pitch.toFixed(0)}° (${bowOn.calmPitch.toFixed(0)}° without it), on the beam it rolls her ${beamOn.roll.toFixed(0)}° (${beamOn.calmRoll.toFixed(0)}°); moored fishing boats keep the sea ${-Math.max(moored['town, clear'], moored['jetty, clear']).toFixed(2)} m under their boards in clear weather, ${-Math.max(moored['town, rain'], moored['jetty, rain']).toFixed(2)} m in the rain, and a storm's crest comes ${Math.max(0, moored['town, storm'], moored['jetty, storm']).toFixed(2)} m over them at the worst` };
}
