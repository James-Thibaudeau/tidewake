// Sea zones: how the sea changes with where you are (docs/shipped-plans.md, Phase 9).
//
// Two things, both measured in world metres with Port Haven at (0, 0):
//   bands   home waters, the coastal sea and the open sea, by distance from Port Haven.
//           A band only changes the weather's odds (weather.js picks by BANDS); the open
//           sea is also drawn a shade darker (openSea).
//   zones   patches of sea with waves of their own (SEA_ZONES). Home waters are clear,
//           shallow and half as rough. Rough water is the opposite: a ring round each of
//           the two hardest landmarks to reach, and a band along the world's edge, where
//           the swell runs high under any sky (the least it can be is ROUGH.floor)
//           and the sea wears at the hull for every metre sailed (roughWear).
//
// The waves ask here on the CPU (waveFactors, from waves.js) and on the GPU
// (SEA_ZONE_GLSL, written out from the same table), so the boat sits on the water
// everywhere.
//
// Each sea is a table of its own (Phase 24): makeSea(def) gives a sea its rules (seaAt,
// waveFactors, bandAt, zoneWeather, openSea, its shader's text), measured from its own
// port. The home sea is HOME_SEA, and the plain exports below are its rules, as they
// always were; the far sea past the chart's edge is FAR_SEA (FAR in config.js). The
// game plays the home sea only until 24.2 (the crossing) makes the far sea live. Pure: no three.js and no DOM, so tools/check.mjs can run it in Node.
// Nothing here draws from the world's rng(): the world is as it was.
// The zones' names are writing, so they are in story-text.js (SEAS), by id.
import { smoothstep, lerp } from './util.js';
import { ROUGH, WORLD_HALF, ERUPTION, FAR } from './config.js';

// Each zone fills a ring round its centre (x, z): full strength from `inner` to `outer`
// metres out (inner 0 = a disc), fading to nothing over `fade` metres beyond the outer
// edge and over `fadeIn` (or `fade`) inside the inner one. Fades are wide (200 m or more)
// so a boat's motion never jumps and the water shows no seam.
//   wave, swell   what the weather's wave scale and swell are multiplied by at full strength
//   shallow       1 = the clear shallows are drawn here (ocean.js)
//   severity      rough water, 1-3: sets the swell's floor and the battering (ROUGH in config.js)
//   landmark      the ring is centred on the island with this `landmark` key. The x and z
//                 here are where world.js puts it; placeSeaZones() reads them from the
//                 world itself once it is built, and tools/check.mjs holds the two together
//   edge          not a ring but a band along the world's edge: its distance is to the
//                 world's centre along the further axis, so `inner` is where the band is
//                 full. An edge band gives way inside the calm pocket of a ring listed
//                 before it, so edge rows go last
//   weather       how much likelier a weather is to come next while the boat is anywhere
//                 inside the zone's outer edge, its calm pocket included (zoneWeather)
// A rough ring's hole is its calm pocket: it holds the whole island and the water you
// land from. The Reach is worst 900 m out and rough from 600 m to 1,500 m; the Rip from
// 600 m to 1,200 m. The Outer Swell fills in over the 200 m before `inner` and is full
// for the last 300 m before the edge's current (boat.js), and on through it: it starts
// 100 m further out than first planned, to stay clear of Windrest.
export const SEA_ZONES = [
  { id: 'home', x: 0, z: 0, inner: 0, outer: 1000, fade: 400, wave: 0.5, swell: 0.5, shallow: 1, severity: 0 },
  { id: 'reach', landmark: 'frost', x: -900, z: -6000, inner: 850, fadeIn: 250, outer: 950, fade: 550, wave: 1.25, swell: 1, severity: 3, weather: { fog: 3 } },
  { id: 'rip', landmark: 'volcano', x: 5200, z: 2600, inner: 850, fadeIn: 250, outer: 950, fade: 250, wave: 1.5, swell: 1, severity: 2 },
  { id: 'swell', edge: true, x: 0, z: 0, inner: WORLD_HALF - 550, fadeIn: 200, outer: WORLD_HALF + 200, fade: 200, wave: 1, swell: 1, severity: 1 },
];

// The open sea starts this far from Port Haven. Every landmark lies beyond it.
export const OPEN_SEA = 3500;
// The open sea is drawn a shade darker, coming on over this many metres either side of
// where it starts. It ends past the world's far corner: nothing lies beyond the edge
// (the gallery's plain sea is out there, and stays plain).
const OPEN_FADE = 400;

// What a band does to the weather: how much likelier a storm or rain is as the next
// weather (1 = the coastal sea, which is the table in weather.js as it stands), and how
// long a storm lasts, in seconds. No storm ever starts in home waters.
// The share of time spent in a storm that these give: none at home, 7.7% on the coast
// and 16.3% in the open sea, where storms are also longer. (Doubling both weights as
// well as lengthening storms gave 21%, nearer three times the coast's than twice.)
export const BANDS = {
  home: { storm: 0, rain: 0.5, stormFor: [80, 170] },
  coastal: { storm: 1, rain: 1, stormFor: [80, 170] },
  open: { storm: 1.5, rain: 1.5, stormFor: [120, 220] },
};

// The far sea (Phase 24): no home waters. A calm pocket round Sable's harbour, as home waters
// are round Port Haven, and the Outer Swell along every edge, the one you come in by and the
// far one included. It has no landmarks, so nothing here is moved once its world is built.
// (`harbour` has no name in SEAS yet: the far sea's words come first, docs/far-sea-text.md.)
export const FAR_ZONES = [
  { id: 'harbour', x: FAR.harbour.x, z: FAR.harbour.z, inner: 0, outer: 900, fade: 400, wave: 0.5, swell: 0.5, shallow: 1, severity: 0 },
  { id: 'swell', edge: true, x: 0, z: 0, inner: FAR.half - 550, fadeIn: 200, outer: FAR.half + 200, fade: 200, wave: 1, swell: 1, severity: 1 },
];

/**
 * Centre each landmark's zone on the island itself, once the world is built: `islands`
 * is the world's list. A zone whose landmark isn't there stays where the table has it.
 * The ashfall goes over Saltmarsh's crossing.
 */
export function placeSeaZones(islands) {
  HOME_SEA.place(islands);
  // the ashfall, over the crossing from Saltmarsh's dock to Saffron Reach's jetty, once both are placed
  const A = islands[ERUPTION.from], B = islands[ERUPTION.to];
  if (A?.dock && B?.dock && A.id === ERUPTION.from && B.id === ERUPTION.to) placeAshfall(A.dock, B.dock);
}

// The ashfall (Phase 13): rough water over Saltmarsh Harbor, Saffron Reach and the channel
// between, there only while the mountain is erupting. It is not a row of SEA_ZONES because
// it comes and goes: the game sets how strong it is (setAshfall, eased over ERUPTION.ash.ease
// seconds so the boat's motion never jumps), and at 0 it is not there at all. It is a disc
// round the middle of the crossing, with still water round each dock (`calm`, then `calmFade`)
// so a boat can lie alongside. Its swell's floor is rough water's at the trip's severity
// (fractional while it changes), and its battering only ERUPTION.ash.wear of rough water's.
export const ASHFALL = { id: 'ashfall', outer: 380, fade: 280, calm: ERUPTION.ash.calm, calmFade: 120, wear: ERUPTION.ash.wear };
// where it is, as the shaders get it (uAshAt): its middle, then each dock; and (uAsh) how
// strong it is, its swell's floor at full strength, and how rough it is drawn (severity / 3)
export const ASH_AT = new Float32Array([3625, 922, 3356.5, 924.2, 3894, 920]);
export const ASH_K = new Float32Array(3);
let ashWear = 0, ashSeverity = 0;

/** Put the ashfall over the crossing from dock `D` to jetty `J` (world.js, once both are placed). */
export function placeAshfall(D, J) {
  ASH_AT.set([(D.x + J.x) / 2, (D.z + J.z) / 2, D.x, D.z, J.x, J.z]);
}

/** How strong the ashfall is (0-1: 0 = not there) and how rough, as a severity 1-3 (fractional between trips). */
export function setAshfall(strength, severity = 1) {
  const sev = Math.max(0, Math.min(3, severity)), lo = Math.floor(sev), hi = Math.min(3, lo + 1), t = sev - lo;
  ASH_K[0] = Math.max(0, Math.min(1, strength));
  ASH_K[1] = lerp(ROUGH.floor[lo], ROUGH.floor[hi], t);
  ASH_K[2] = sev / 3;
  ashWear = lerp(ROUGH.wear[lo], ROUGH.wear[hi], t);
  ashSeverity = sev;
}

/** How much of the ashfall there is at a point (0-1). */
export function ashAt(x, z) {
  if (!(ASH_K[0] > 0)) return 0;
  const d = Math.hypot(x - ASH_AT[0], z - ASH_AT[1]);
  if (d >= ASHFALL.outer + ASHFALL.fade) return 0;
  const still = (i) => smoothstep(ASHFALL.calm, ASHFALL.calm + ASHFALL.calmFade, Math.hypot(x - ASH_AT[i], z - ASH_AT[i + 1]));
  return ASH_K[0] * (1 - smoothstep(ASHFALL.outer, ASHFALL.outer + ASHFALL.fade, d)) * still(2) * still(4);
}

const fadeIn = (Z) => Z.fadeIn ?? Z.fade;
const hasPocket = (Z) => !!Z.severity && Z.inner > 0 && !Z.edge;

/** How strongly a zone holds `d` metres from its centre: 1 inside its ring, 0 past the fades. */
export function zoneStrength(Z, d) {
  const out = 1 - smoothstep(Z.outer, Z.outer + Z.fade, d);
  return Z.inner > 0 ? out * smoothstep(Z.inner - fadeIn(Z), Z.inner, d) : out;
}

/**
 * A sea's rules, from its table:
 *   id       'home' or 'far'
 *   half     the world spans -half..half on x and z
 *   origin   its port ({ x, z }): the bands and the open sea's darker water are measured from it
 *   zones    its rows, as SEA_ZONES (edge bands last); `at`, if given, the Float32Array the
 *            shaders get their centres from (made from the rows if not)
 *   home     the id of the row that is home waters (the 'home' band), or null for none
 *   open     the open sea starts this far from the port
 * The ashfall is the same in every sea: it is there only while the game says (setAshfall).
 */
export function makeSea(def) {
  const zones = def.zones, at = def.at || new Float32Array(zones.flatMap((Z) => [Z.x, Z.z]));
  const O = def.origin, open = def.open, homeRow = zones.findIndex((Z) => Z.id === def.home);
  // the darker water ends past the corner furthest from the port
  const corner = Math.max(...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([sx, sz]) => Math.hypot(sx * def.half - O.x, sz * def.half - O.z)));
  const openEnd = Math.ceil(corner / 500) * 500 + 500;

  /** How far (x, z) is from zone `i`, the way that zone measures it. */
  function zoneDistance(i, x, z) {
    const dx = x - at[i * 2], dz = z - at[i * 2 + 1];
    return zones[i].edge ? Math.max(Math.abs(dx), Math.abs(dz)) : Math.hypot(dx, dz);
  }

  /**
   * What the wave scale and the swell are multiplied by at a point, into out[0] and
   * out[1], and the least the swell is there whatever the weather, into out[2].
   * This is the one the waves call for every sample, so it makes nothing new.
   */
  function waveFactors(x, z, out) {
    let wave = 1, swell = 1, floor = 0, calm = 1;
    for (let i = 0; i < zones.length; i++) {
      const Z = zones[i], d = zoneDistance(i, x, z);
      let k = zoneStrength(Z, d);
      if (Z.edge) k *= calm;
      else if (hasPocket(Z) && d < Z.inner) calm *= smoothstep(Z.inner - fadeIn(Z), Z.inner, d);
      if (k <= 0) continue;
      wave *= 1 + (Z.wave - 1) * k;
      swell *= 1 + (Z.swell - 1) * k;
      if (Z.severity) floor = Math.max(floor, ROUGH.floor[Z.severity] * k);
    }
    if (ASH_K[0] > 0) floor = Math.max(floor, ASH_K[1] * ashAt(x, z));
    out[0] = wave; out[1] = swell; out[2] = floor;
    return out;
  }

  /** How much of the open sea's darker water there is `d` metres from the port (0-1). */
  function openSea(d) {
    return smoothstep(open - OPEN_FADE, open + OPEN_FADE, d) * (1 - smoothstep(openEnd, openEnd + OPEN_FADE, d));
  }

  /**
   * The sea at a point:
   *   shallow    how much of the clear shallows (0-1)
   *   rough      how far into rough water you are (0-1), its `severity` (1-3) and which
   *              zone that is (`roughZone`, an id); where two overlap, the one with the
   *              heavier swell
   *   zone       the zone you are in (an id from the table), or null in plain sea
   *   wave, swell   the factors the waves use there, and `floor`, the least the swell is
   *   open       how much of the open sea's darker water (0-1)
   */
  function seaAt(x, z, out = {}) {
    let shallow = 0, rough = 0, severity = 0, roughZone = null, zone = null, top = 0, wave = 1, swell = 1, floor = 0, calm = 1;
    for (let i = 0; i < zones.length; i++) {
      const Z = zones[i], d = zoneDistance(i, x, z);
      let k = zoneStrength(Z, d);
      if (Z.edge) k *= calm;
      else if (hasPocket(Z) && d < Z.inner) calm *= smoothstep(Z.inner - fadeIn(Z), Z.inner, d);
      if (k <= 0) continue;
      wave *= 1 + (Z.wave - 1) * k;
      swell *= 1 + (Z.swell - 1) * k;
      if (Z.shallow) shallow = Math.max(shallow, k * Z.shallow);
      if (Z.severity && ROUGH.floor[Z.severity] * k > floor) { floor = ROUGH.floor[Z.severity] * k; rough = k; severity = Z.severity; roughZone = Z.id; }
      if (k > top) { top = k; zone = Z.id; }
    }
    const ash = ashAt(x, z);
    if (ash > 0) {
      if (ASH_K[1] * ash > floor) { floor = ASH_K[1] * ash; rough = ash; severity = Math.max(1, Math.round(ashSeverity)); roughZone = ASHFALL.id; }
      if (ash > top) { top = ash; zone = ASHFALL.id; }
    }
    out.shallow = shallow; out.rough = rough; out.severity = severity; out.roughZone = roughZone;
    out.wear = roughZone === ASHFALL.id ? ashWear * ASHFALL.wear : ROUGH.wear[severity];
    out.zone = top >= 0.5 ? zone : null;
    out.wave = wave; out.swell = swell; out.floor = floor;
    out.open = openSea(Math.hypot(x - O.x, z - O.z));
    return out;
  }

  const goldSea = {};
  /**
   * What sunken treasure or salvage lying at (x, z) is worth, against the same find in
   * plain sea: 1 there, rising to ROUGH.gold in the worst of a rough zone.
   */
  const goldBonus = (x, z) => 1 + (ROUGH.gold - 1) * seaAt(x, z, goldSea).rough;

  /** 'home', 'coastal' or 'open': home waters (if the sea has any) reach to the middle of their fade. */
  function bandAt(x, z) {
    if (homeRow >= 0 && zoneStrength(zones[homeRow], zoneDistance(homeRow, x, z)) >= 0.5) return 'home';
    return Math.hypot(x - O.x, z - O.z) >= open ? 'open' : 'coastal';
  }

  /**
   * What the zone round a point does to the weather's odds: the `weather` of the first zone
   * whose outer edge (the middle of its fade) holds the point, or null. The Frostspire
   * Reach breeds fog, out to its edge and in to the island itself.
   */
  function zoneWeather(x, z) {
    for (let i = 0; i < zones.length; i++) {
      const Z = zones[i];
      if (Z.weather && !Z.edge && zoneDistance(i, x, z) < Z.outer + Z.fade / 2) return Z.weather;
    }
    return null;
  }

  /** Centre each landmark's zone on the island with that landmark (`islands`: its world's list). */
  function place(islands) {
    zones.forEach((Z, i) => {
      const I = Z.landmark && islands.find((x) => x.landmark === Z.landmark);
      if (!I) return;
      Z.x = I.x; Z.z = I.z;
      at[i * 2] = I.x; at[i * 2 + 1] = I.z;
    });
  }

  const S = { id: def.id, half: def.half, origin: O, zones, at, open, openEnd, home: def.home ?? null, zoneDistance, waveFactors, openSea, seaAt, goldBonus, bandAt, zoneWeather, place };
  S.glsl = seaGlsl(S);
  return S;
}

/** The swell at a place, given the weather's: the zone's share of it, or its floor if that is more. */
export const swellAt = (sea, weatherSwell) => Math.max(weatherSwell * sea.swell, sea.floor);

/**
 * What rough water takes for each metre sailed, as a share of the hull's full strength:
 * `sea` from seaAt, `sailLevel` 0-2 (less with the sails reefed), `keel` the keel's
 * resistance (0-1), of which only part counts.
 */
export function roughWear(sea, sailLevel, keel) {
  if (!sea.severity) return 0;
  return ((sea.wear ?? ROUGH.wear[sea.severity]) / 1000) * sea.rough * ROUGH.sail[sailLevel] * (1 - keel * ROUGH.keel);
}

/**
 * The next weather, from a list of choices (a weather may be listed twice to make it
 * likelier), weighted by the band the boat is in and, if it is in a zone with weather of
 * its own, by that too (`more`, from zoneWeather). `rnd` is a random number in 0-1.
 */
export function pickByBand(options, band, rnd, more = null) {
  const B = BANDS[band] || BANDS.coastal;
  const weight = (type) => (B[type] ?? 1) * (more?.[type] ?? 1);
  let total = 0;
  for (const o of options) total += weight(o);
  if (!(total > 0)) return options[0];
  let at = rnd * total;
  for (const o of options) {
    at -= weight(o);
    if (at < 0) return o;
  }
  return options[options.length - 1];
}

// ---- the same table for the shaders: one line a zone, in the table's order
const f = (v) => v.toFixed(6);
const inGlsl = (Z) => `smoothstep(${f(Z.inner - fadeIn(Z))}, ${f(Z.inner)}, d)`;
function zoneGlsl(Z, i) {
  const d = Z.edge ? `max(abs(w.x - uSeaZone[${i}].x), abs(w.y - uSeaZone[${i}].y))` : `distance(w, uSeaZone[${i}])`;
  let line = `  d = ${d}; s = ${Z.inner > 0 ? inGlsl(Z) + ' * ' : ''}(1.0 - smoothstep(${f(Z.outer)}, ${f(Z.outer + Z.fade)}, d))${Z.edge ? ' * calm' : ''};`;
  if (Z.wave !== 1 || Z.swell !== 1) line += ` k.xy *= mix(vec2(1.0), vec2(${f(Z.wave)}, ${f(Z.swell)}), s);`;
  if (Z.shallow) line += ` look.x = max(look.x, ${f(Z.shallow)} * s);`;
  if (Z.severity) line += ` k.z = max(k.z, ${f(ROUGH.floor[Z.severity])} * s); look.y = max(look.y, ${f(Z.severity / 3)} * s);`;
  if (hasPocket(Z)) line += ` calm *= ${inGlsl(Z)};`;
  return `${line} // ${Z.id}`;
}

// The ashfall, as ashAt() above: nothing at all while uAsh.x is 0.
const ashGlsl = () => {
  const A = ASHFALL, still = (i) => `smoothstep(${f(A.calm)}, ${f(A.calm + A.calmFade)}, distance(w, uAshAt[${i}]))`;
  return `if (uAsh.x > 0.0) { d = distance(w, uAshAt[0]); s = uAsh.x * (1.0 - smoothstep(${f(A.outer)}, ${f(A.outer + A.fade)}, d)) * ${still(1)} * ${still(2)}; k.z = max(k.z, uAsh.y * s); look.y = max(look.y, uAsh.z * s); } // ashfall`;
};

// A sea's zone code for the shaders. The numbers of its table are written in, so a shader
// draws one sea: the far sea's (FAR_SEA.glsl) is ready for 24.2 and is not compiled yet.
// A point `p` is in the space being drawn; uSeaOrigin is where that space's origin lies
// in the world (ashore, a level is drawn round its own island). uSeaFloor is how much of
// the swell's floor is let through (waves.js, updateWaves: less ashore).
function seaGlsl(S) {
  const O = S.origin, at = (v) => (v ? ` - vec2(${f(O.x)}, ${f(O.z)})` : '');
  return /* glsl */ `
uniform vec2 uSeaOrigin;
uniform vec2 uSeaZone[${S.zones.length}];
uniform float uSeaFloor;
uniform vec2 uAshAt[3];
uniform vec3 uAsh;
// The sea at p. k: what the wave scale (x) and the swell (y) are multiplied by, and the
// least the swell is (z). look: how much to draw of the clear shallows (x), of rough
// water (y: 1 at the worst of the roughest zone) and of the open sea's darker water (z).
void seaZones(vec2 p, out vec3 k, out vec3 look) {
  vec2 w = p + uSeaOrigin; float d; float s; float calm = 1.0;
  k = vec3(1.0, 1.0, 0.0); look = vec3(0.0);
${S.zones.map(zoneGlsl).join('\n')}
  ${ashGlsl()}
  k.z *= uSeaFloor;
  d = length(w${at(O.x || O.z)}); look.z = smoothstep(${f(S.open - OPEN_FADE)}, ${f(S.open + OPEN_FADE)}, d) * (1.0 - smoothstep(${f(S.openEnd)}, ${f(S.openEnd + OPEN_FADE)}, d));
}
vec3 seaWaveK(vec2 p) { vec3 k; vec3 look; seaZones(p, k, look); return k; }
`;
}

// ---- the seas
// The home sea: the table above, round Port Haven.
export const HOME_SEA = makeSea({ id: 'home', half: WORLD_HALF, origin: { x: 0, z: 0 }, zones: SEA_ZONES, home: 'home', open: OPEN_SEA });
// The far sea, round Sable's harbour (FAR in config.js).
export const FAR_SEA = makeSea({ id: 'far', half: FAR.half, origin: { x: FAR.harbour.x, z: FAR.harbour.z }, zones: FAR_ZONES, home: null, open: FAR.open });
/** A sea's rules by its name ('home' or 'far'). */
export const seaNamed = (id) => (id === 'far' ? FAR_SEA : HOME_SEA);

// The home sea's rules, as every file has always asked for them.
// Where each zone's centre is, as the shaders get it (uSeaZone): x, z for each row.
export const ZONE_AT = HOME_SEA.at;
export const zoneDistance = HOME_SEA.zoneDistance;
export const waveFactors = HOME_SEA.waveFactors;
export const openSea = HOME_SEA.openSea;
export const seaAt = HOME_SEA.seaAt;
export const goldBonus = HOME_SEA.goldBonus;
export const bandAt = HOME_SEA.bandAt;
export const zoneWeather = HOME_SEA.zoneWeather;

// Include once in any shader that asks for the waves (waves.js does, in WAVE_GLSL): the home sea's.
export const SEA_ZONE_GLSL = HOME_SEA.glsl;
