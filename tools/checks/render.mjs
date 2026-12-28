// The renderer (docs/rendering-plan.md): the quality settings, Low as it always was; every kind of material,
// every file with shaders of its own and every file that colours shapes by hand is one the plan knows of
// (tools/render-kinds.json), so nothing is missed when the light changes; the light from the sky (as bright as the
// light it stands in for, and the same to the last digit where there is no sky) and what things are made of (every
// surface in bounds and painted, `plain` nothing at all, marks cut hard, the shade's edge blind to bumps, nothing glowing); and where things touch (which
// setting has what, two tones of the shade's own colour in any light, alpha left alone, nothing that changes by the frame); and the lens (which
// setting has what, a smear as long at any frame rate and never on a walk or a cut, shafts only from a low sun, nothing soft in play); and
// the size High is drawn at while frames run slow, on made-up machines and screens (down in seconds, back up without going to and fro, and
// a hitch, a hidden tab, a cut, a slow screen and a busy page no reason to lose sharpness).
import { join, relative, sep } from 'node:path';
import { readFileSync } from '../check-runner.mjs';
import { ROOT, SRC, GALLERY, rel, load, files, source, lineOf } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';

// ---- the finish (render/look.js): what the picture's exposure, curve and moods may do to a colour
const linear = (hex) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
/** As the eye sees a colour (CIE Lab): how light it is (0-100), and two numbers for its hue and strength. */
function lab([r, g, b]) {
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const apart = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const SWATCH = { most: 17.5, mean: 8, skin: 5.2 }; // (how far a sunlit paint may be from its swatch, all of them and on average; how much darker a skin may look)

async function finish(errors) {
  const { MOODS, BLOOM, CURVE, EASE, moodOf, finished } = await load('render/look.js');
  const { PAINTS } = await load('paints.js'), { SKIN_TONES } = await load('cosmetics.js');
  const say = (text) => errors.push(`render/look.js: ${text}`), light = (c, M) => lab(finished(c, M))[0], grey = (v) => [v, v, v];
  if (!(BLOOM.from >= 1.15 && BLOOM.whole > BLOOM.from)) say(`bloom starts at ${BLOOM.from}: white sails and snow come to 1, and only lights may glow`);
  if (!(CURVE.knee > 0.5 && CURVE.knee < 0.9) || !(EASE.darker > 0 && EASE.lighter > 0)) say('the curve or the easing is out of bounds');
  for (const [name, M] of Object.entries(MOODS)) {
    if (!(M.exposure >= 0.9 && M.exposure <= 1.3)) say(`${name} is exposed at ${M.exposure} (0.9 to 1.3)`);
    if (light([0, 0, 0], M) > 0.01) say(`${name}: black is no longer black`);
    let last = -1;
    for (let v = 0; v <= 8; v += v < 1.5 ? 0.01 : 0.25) { const l = light(grey(v), M); if (!(l >= last - 1e-6)) { say(`${name}: a light of ${v.toFixed(2)} comes out darker than a weaker one`); break; } last = l; }
    if (light(grey(1), M) < 88) say(`${name}: white comes out grey (${light(grey(1), M).toFixed(0)} of 100)`);
  }
  // a painted hull in the sun is its swatch's colour, and nobody's face sinks into the dark
  const noon = moodOf({}), off = PAINTS.filter((p) => p.kind === 'paint' || p.kind === 'cloth').map((p) => [p.name, apart(lab(linear(p.color)), lab(finished(linear(p.color), noon)))]);
  for (const [name, d] of off) if (d > SWATCH.most) say(`${name} in the sun is ${d.toFixed(1)} from its swatch (${SWATCH.most} at most)`);
  const mean = off.reduce((n, [, d]) => n + d, 0) / off.length;
  if (mean > SWATCH.mean) say(`paints in the sun are ${mean.toFixed(1)} from their swatches on average (${SWATCH.mean} at most)`);
  for (const M of [noon, moodOf({ fixed: 'studio' })]) for (const S of SKIN_TONES) {
    const c = linear(Object.values(S).find((v) => /^#[0-9a-f]{6}$/i.test(v))), sunk = lab(c)[0] - light(c, M);
    if (sunk > SWATCH.skin) say(`the skin tone ${S.name} looks ${sunk.toFixed(1)} darker than it is (${SWATCH.skin} at most)`);
  }
  // you can see in the dark: nothing dim is darker at night or in a storm for the mood of it
  for (const [name, s] of Object.entries({ night: { night: 1 }, storm: { overcast: 1, storm: 1 }, 'a storm at night': { night: 1, overcast: 1, storm: 1 }, ashfall: { overcast: 1, ash: 1 } }))
    for (const v of [0.01, 0.03, 0.08]) if (light(grey(v), moodOf(s)) < light(grey(v), noon)) say(`${name} makes a dim grey (${v}) darker than noon does`);
  // and one mood turns into the next without a jump, whatever the hour and the weather
  const keys = ['golden', 'night', 'overcast', 'storm', 'ash'], steps = 10;
  for (let n = 0; n < 2 ** keys.length; n++) for (const k of keys) {
    const s = Object.fromEntries(keys.map((q, i) => [q, (n >> i) & 1]));
    let was = null;
    for (let i = 0; i <= steps; i++) { const l = lab(finished([0.3, 0.25, 0.2], moodOf({ ...s, [k]: i / steps }))); if (was && !(apart(l, was) < 2)) say(`the mood jumps as ${k} comes on`); was = l; }
  }
  return `${Object.keys(MOODS).length} moods, paints ${mean.toFixed(1)} from their swatches`;
}

/** The light from the sky (render/sky-rules.js). */
async function skyLight(errors) {
  const { SKY, faceDir, project, fromHemi, lightOn, ambientOf, belowOf, lum } = await load('render/sky-rules.js'), say = (t) => errors.push(`render/sky-rules.js: ${t}`);
  const near = (a, b, by) => a.every((v, i) => Math.abs(v - b[i]) <= by), cube = (at) => { const sum = new Float64Array(27); for (let f = 0; f < 6; f++) project(f, (c, r) => at(f, c, r)).forEach((v, i) => { sum[i] += v; }); return sum; };
  const dirOf = (f, c, r) => { const d = faceDir(f, (2 * (c + 0.5)) / SKY.size - 1, (2 * (r + 0.5)) / SKY.size - 1), l = Math.hypot(...d); return d.map((v) => v / l); };
  // a hemisphere light's nine numbers are that light, whichever way a face looks: where there is no sky, nothing changes
  const up = [0.86, 0.94, 1], down = [0.28, 0.38, 0.48], hemi = fromHemi(up, down);
  for (const [x, y, z] of [[0, 1, 0], [0, -1, 0], [1, 0, 0], [0, 0.6, 0.8]]) {
    const want = up.map((u, k) => down[k] + (u - down[k]) * (0.5 * y + 0.5));
    if (!near(lightOn(hemi, x, y, z), want, 1e-4)) say(`a hemisphere light comes out different on a face looking (${x}, ${y}, ${z})`);
  }
  // the cube is added up the right way round: an even sky is even, and one bright to the south lights what faces south
  if (!near(lightOn(cube(() => [1, 1, 1]), 0, 1, 0), [Math.PI, Math.PI, Math.PI], 0.03)) say('an even sky of 1 does not light a face by pi');
  const south = cube((f, c, r) => (dirOf(f, c, r)[2] > 0 ? [1, 1, 1] : [0, 0, 0]));
  if (!(lightOn(south, 0, 0, 1)[0] > 5 * Math.abs(lightOn(south, 0, 0, -1)[0]))) say('a sky bright to the south lights what faces north');
  // and by any sky the ambient is as bright in all as the hemisphere light was, never black on any side
  for (const [name, top, horizon, night] of [['noon', [0.12, 0.35, 0.8], [0.6, 0.8, 0.95], 0], ['sunset', [0.3, 0.25, 0.5], [1, 0.45, 0.15], 0], ['night', [0.004, 0.006, 0.05], [0.01, 0.015, 0.09], 1]]) {
    const below = belowOf(down, up, (lum(...top) + lum(...horizon)) / 2, true), sky = cube((f, c, r) => { const y = dirOf(f, c, r)[1]; return y < 0 ? below : horizon.map((h, k) => h + (top[k] - h) * y ** 0.6); });
    const a = ambientOf(sky, hemi, night), l = (sh) => lum(sh[0], sh[1], sh[2]);
    if (Math.abs(l(a) / l(hemi) - 1) > 1e-6) say(`${name}: the ambient is ${(l(a) / l(hemi)).toFixed(2)} times as bright as the light it stands in for`);
    for (const d of [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) { const k = lum(...lightOn(a, ...d)) / lum(...lightOn(hemi, ...d)); if (!(k > 0.6 && k < 1.5)) say(`${name}: a face looking (${d}) gets ${k.toFixed(2)} times the light it did (0.6 to 1.5)`); }
  }
}

/** What things are made of (render/surfaces.js, surface-paint.js, toon-light.js). */
async function surfaces(errors) {
  const { SURFACES, SURFACE_NAMES, SHINE, STEPS, MOST, FADE, AXIS, surfOf, surfaceAt } = await load('render/surfaces.js'), { SIZE, paintTile } = await load('render/surface-paint.js'), { BLOOM } = await load('render/look.js');
  const say = (t) => errors.push(`render/surfaces.js: ${t}`);
  if (SURFACE_NAMES[0] !== 'plain' || SURFACE_NAMES.length >= AXIS) say('plain comes first, and there is room for 63 more');
  const P = SURFACES.plain;
  if (P.rough !== 1 || ['metal', 'mirror', 'bump', 'mark', 'wash', 'wet', 'drift'].some((k) => P[k] !== 0)) say('plain must be nothing at all: it is what every shape is that says nothing');
  if (!(MOST < BLOOM.from)) say(`a surface may come to ${MOST}, and bloom starts at ${BLOOM.from}: only lights glow`);
  if (!(FADE[0] >= 10 && FADE[1] > FADE[0] && FADE[1] <= 80)) say(`marks fade from ${FADE.join(' to ')} m`);
  if (STEPS.light.length !== STEPS.at.length + 1 || STEPS.light.some((v, i, a) => i && v <= a[i - 1])) say('the steps of a mirrored sky must go up');
  for (const [name, S] of Object.entries(SURFACES)) {
    for (const k of ['rough', 'metal', 'mirror', 'bump', 'mark', 'wash', 'wet', 'drift']) if (!(S[k] >= 0 && S[k] <= 1)) say(`${name}'s ${k} is ${S[k]} (0 to 1)`);
    if (S.mark > 0.4 || S.wash > 0.12) say(`${name} is marked too hard (mark ${S.mark}, wash ${S.wash}: 0.4 and 0.12 at most): the paint under it must still read`);
    if (S.mirror && S.rough >= SHINE.none) say(`${name} mirrors the sky and is rough`);
    for (const axis of [0, 1, 2]) { const at = surfaceAt(surfOf(name, axis)); if (at.name !== name || (name !== 'plain' && at.axis !== axis)) say(`${name}'s number doesn't read back`); }
    // painted: cut hard (a plank has its own colour, a second tone, a seam, and nothing between), and joined to itself all round
    const T = paintTile(name), between = [0, 0], step = [0, 0], n = SIZE * SIZE;
    if (name === 'plain') continue;
    for (let i = 0; i < n; i++) if (S.mark && T[i * 4 + 3] > 77 && T[i * 4 + 3] < 178) between[0]++;
    for (let k = 0; k < SIZE; k++) for (const [a, b, q] of [[k * SIZE, k * SIZE + SIZE - 1, 0], [k * SIZE + 63, k * SIZE + 64, 1]]) step[q] += Math.abs(T[a * 4 + 3] - T[b * 4 + 3]);
    if (between[0] / n > 0.17) say(`${name}: ${((100 * between[0]) / n).toFixed(0)}% of its tile is neither marked nor clear (17% at most): that is a smudge, not a stroke`);
    if (step[0] / SIZE > step[1] / SIZE + 45) say(`${name}: its tile doesn't join up at its edge`);
  }
  // the edge of the shade is the plain shape's: no bump may reach the light
  const text = source[join(SRC, 'render', 'toon-light.js')], direct = text.match(/const pars = .*\n/)?.[0] || '';
  if (!direct.includes('dot( geometryNormal, directLight.direction )') || direct.includes('surfN')) errors.push('render/toon-light.js: the light must be worked out from the plain shape (geometryNormal), never the bumped one');
  if (/\bnormal\s*=[^=]/.test(text.replace(/surfN = normal;|vSurfNor = normal;/g, ''))) errors.push('render/toon-light.js: something changes `normal`, which the light and its shade are worked out from');
  if (!/if \(f\.surfaces\) installSurfaces/.test(source[join(SRC, 'fx.js')])) errors.push('fx.js: surfaces are compiled in only where the setting has them (Low: never)');
  // the ship: every colour a part is given says what it is made of
  const made = source[join(SRC, 'boat', 'made-of.js')], known = new Set([...made.matchAll(/'(#[0-9a-f]{6})'/g)].map((m) => m[1]));
  for (const f of files) if (f.startsWith(join(SRC, 'boat')) && /from '\.\/made-of\.js'/.test(source[f])) source[f].split('\n').forEach((line, i) => { if (/\bpart\(/.test(line)) for (const [, c] of line.matchAll(/'(#[0-9a-f]{6})'/g)) if (!known.has(c)) errors.push(`${rel(f)}:${i + 1}: ${c} is in no list in boat/made-of.js: say what it is made of (or plain)`); });
  // the land: the same of the shared props and the islands' pieces, each colour in one list of a surface there is; and every paint of the ground
  const { LAND, groundKinds, seaGroundKinds } = await load('land-surfaces.js'), listed = new Map(), land = (t) => errors.push(`land-surfaces.js: ${t}`);
  for (const [name, list] of Object.entries(LAND)) {
    if (!SURFACES[name]) land(`there is no surface called "${name}"`);
    for (const c of list) { if (listed.has(c)) land(`${c} is both ${listed.get(c)} and ${name}: keep it in one list, and pass \`surf\` where it is the other`); listed.set(c, name); }
  }
  const drawn = /\bnew THREE\.(Color|Mesh\w+Material)\(|toonMaterial\(|addColorStop|fillStyle|strokeStyle/; // (a picture's colours, or a material's: no shape is painted in them)
  for (const f of files) if (/import \{[^}]*\blandPart\b[^}]*\} from/.test(source[f])) source[f].split('\n').forEach((line, i) => {
    if (drawn.test(line) || (f === join(SRC, 'world.js') && !line.includes('landPart('))) return;
    for (const [, c] of line.matchAll(/'(#[0-9a-f]{6})'/g)) if (!listed.has(c)) errors.push(`${rel(f)}:${i + 1}: ${c} is in no list in land-surfaces.js: say what it is made of (or plain)`);
  });
  for (const look of ['temperate', 'rocky', 'tropical', 'volcanic', 'cold', 'russet']) {
    const kinds = groundKinds(look);
    for (const f of ['levelgen.js', 'coast-art.js']) for (const [, , a, b] of source[join(SRC, 'ashore', f)].matchAll(/\bpaint\((.*?)('\w+')(?:(?: : |, )('\w+'))?\)/g)) for (const q of [a, b]) if (q && !(kinds[q.slice(1, -1)] > 0)) errors.push(`ashore/${f}: the ground's paint ${q} is not in land-surfaces.js`);
  }
  if ([{}, { volcanic: true }, { volcanic: true, ashen: true }].some((I) => seaGroundKinds(I).length !== 5 || seaGroundKinds(I).some((k, i) => (i < 4 ? !(k > 0) : k !== 0)))) land('the ground at sea is five kinds, and only the last (lava, which glows) is plain');
  return `${SURFACE_NAMES.length} surfaces`;
}

/** Where things touch (render/contact-rules.js, contact.js). */
async function touching(errors, TIERS) {
  const { CONTACT, FINE, BAND, shadeOf, tonesOf, TONES_GLSL } = await load('render/contact-rules.js'), say = (t) => errors.push(`render/contact-rules.js: ${t}`);
  const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], both = (T) => ['occlusion', 'contact'].map((e) => T.effects.includes(e)).join();
  const want = { low: 'false,false', medium: 'true,false', high: 'true,true', ultra: 'true,true' };
  for (const [q, T] of Object.entries(TIERS)) if (both(T) !== want[q]) errors.push(`render/tiers.js: ${q} has occlusion and contact shadows ${both(T)}: Low none, Medium occlusion alone, High and Ultra both`);
  const work = (F) => F.ways * F.looks + F.steps;
  if (!(work(FINE[TIERS.ultra.touch]) > work(FINE[TIERS.high.touch]))) errors.push('render/tiers.js: Ultra looks no finer than High for where things touch');
  // the shade is the toon band's own (toon.js), and the tones are that shade: two of them, each darker than the last, never black
  const band = source[join(SRC, 'toon.js')].match(/new Uint8Array\(\[(\d+), 255\]\)/);
  if (!band || Math.abs(band[1] / 255 - BAND) > 1e-9) say(`the shaded band is ${band?.[1]} of 255 in toon.js, and ${BAND * 255} here`);
  for (const [name, ambient, sun] of [['noon', [0.7, 0.85, 1], [2.6, 2.5, 2.2]], ['sunset', [0.6, 0.5, 0.7], [2.2, 1.2, 0.5]], ['night', [0.2, 0.28, 0.5], [0.12, 0.16, 0.25]], ['a storm', [0.6, 0.66, 0.7], [0.2, 0.2, 0.2]], ['no sun at all', [0.5, 0.5, 0.5], [0, 0, 0]]]) {
    const S = shadeOf(ambient, sun), [one, two] = tonesOf(ambient, sun, true), [none, dark] = tonesOf(ambient, sun, false);
    if (!(lum(two) < lum(one) - 0.05 && lum(one) < 0.95)) say(`${name}: in the sun the two tones are ${lum(one).toFixed(2)} and ${lum(two).toFixed(2)}: they must be told apart from each other and from the light`);
    if (lum(S) < CONTACT.deep && two.some((v, i) => Math.abs(v - S[i]) > 1e-9)) say(`${name}: the deep tone isn't the shade's own colour`);
    if (lum(two) < 0.35 || lum(dark) < 0.6) say(`${name}: a corner goes down to ${Math.min(lum(two), lum(dark)).toFixed(2)} of its light: that is a hole, not a shade`);
    if (none.some((v) => v !== 1) || !(lum(dark) < 0.95 && lum(dark) > lum(two))) say(`${name}: what is in the shade already gets one tone, lighter than in the sun`);
  }
  if (!(CONTACT.cut[0] > 0 && CONTACT.cut[0] < CONTACT.cut[1] && CONTACT.cut[1] < 1)) say('the two tones are cut in the wrong order');
  // the march covers what the sun's maps leave lit, and is over before it shows how short it is
  const bias = Number(source[join(SRC, 'render', 'cel-shadows.js')].match(/[^\w]bias: ([\d.]+)/)?.[1]);
  if (!(CONTACT.march > bias)) say(`contact shadows reach ${CONTACT.march} m, and the shadow maps leave the first ${bias} m lit`);
  // laid on without a word of alpha, in a fixed pattern, by a sum the CPU has too
  const text = source[join(SRC, 'render', 'contact.js')];
  if (!/blendSrcAlpha: THREE\.ZeroFactor, blendDstAlpha: THREE\.OneFactor/.test(text)) errors.push("render/contact.js: the scene's alpha is TAA's: it must be left as it is");
  if (/uTime|Math\.random|\brand\(|uFrame/.test(text)) errors.push('render/contact.js: something in it changes from frame to frame, and would swim or flicker');
  if (!TONES_GLSL.includes(String(+BAND.toFixed(5))) || !TONES_GLSL.includes(String(CONTACT.deep))) say('the shader and the CPU go by different numbers');
  if (!/setOpaqueSort\(inTurn\)[\s\S]*finally \{[^}]*setOpaqueSort\(null\)/.test(text)) errors.push('render/contact.js: the order things are drawn in must be put back after the scene, or the paint yard is drawn in it too');
}

/** What the lens does to a finished frame (render/lens-rules.js). */
async function lens(errors, TIERS) {
  const { AT, BLUR, SHAFTS, SOFT, smearOf, blurFor, shaftsFor, softAt } = await load('render/lens-rules.js'), say = (t) => errors.push(`render/lens-rules.js: ${t}`);
  const want = { low: '', medium: '', high: 'blur,soft', ultra: 'blur,shafts,soft' }, soft = { low: '', medium: '', high: 'creator', ultra: 'creator,bench' };
  for (const [q, T] of Object.entries(TIERS)) {
    const has = ['blur', 'shafts', 'soft'].filter((e) => T.effects.includes(e)).join();
    if (has !== want[q]) errors.push(`render/tiers.js: ${q} has ${has || 'nothing'} of the lens, and should have ${want[q] || 'nothing'}`);
    if (has && !T.effects.includes('taa')) errors.push(`render/tiers.js: ${q} has ${has} and no TAA, whose picture they work on`);
    if ((T.softAt || []).join() !== soft[q]) errors.push(`render/tiers.js: ${q} has a soft background in ${T.softAt}, and should have it in ${soft[q] || 'nothing'}`);
    for (const at of T.softAt || []) if (!SOFT.radius[at] || !SOFT[at]) say(`no soft background is called "${at}"`);
  }
  // motion blur: a quarter of a frame, 12 pixels at most, and as long at any frame rate and in a picture of any size
  if (BLUR.shutter > 0.25 || BLUR.most > 12) say(`the shutter is open ${BLUR.shutter} of a frame and a smear up to ${BLUR.most} pixels long: a quarter, and 12, at most`);
  if (!(BLUR.most / 4 <= 3 && BLUR.short / 2 <= 2)) say('the looks along a smear are more than 3 pixels apart: it comes out as copies, not a smear');
  for (const speed of [0, 60, 600, 1700, 3400, 9000]) {
    const at60 = smearOf(speed / 60, 1 / 60);
    for (const fps of [30, 50, 120, 144]) if (Math.abs(smearOf(speed / fps, 1 / fps) - at60) > 1e-6) say(`what moves ${speed} pixels a second smears ${smearOf(speed / fps, 1 / fps).toFixed(2)} pixels at ${fps} frames a second, and ${at60.toFixed(2)} at 60`);
    if (Math.abs(smearOf(speed / 120, 1 / 60, AT / 2) * 2 - at60) > 1e-6) say(`a picture half the size doesn't smear half as far (${speed} pixels a second)`);
    if (at60 > BLUR.most) say(`a smear is ${at60} pixels long`);
  }
  const turn = smearOf(28, 1 / 60), straight = smearOf(3.3, 1 / 60);
  if (!(turn > 3 && turn < 9)) say(`a hard turn smears the middle of the picture ${turn.toFixed(1)} pixels: 3 to 9, felt and not seen`);
  if (straight >= BLUR.least) say(`sailing straight on at 6 m/s smears ${straight.toFixed(1)} pixels: nothing should`);
  if (smearOf(AT * 0.8, 1 / 60) !== 0) say('something put elsewhere between two frames is smeared all the way there');
  for (const [name, s, k] of [['at the helm', { mode: 'sailing' }, 1], ['crossing', { mode: 'crossing' }, 1], ['through the spyglass', { mode: 'sailing', spyglass: true }, 0], ['walking', { mode: 'ashore' }, 0], ['down a slide', { mode: 'ashore', ride: {} }, 1], ['on a run', { mode: 'ashore', run: {} }, 1],
    ...['title', 'docking', 'docked', 'landing', 'wrecking', 'wrecked'].map((mode) => [mode, { mode }, 0])]) if (blurFor(s) !== k) say(`${name}, motion blur is ${blurFor(s)}, and should be ${k}`);
  const fx = source[join(SRC, 'fx.js')], blur = source[join(SRC, 'render', 'motion-blur.js')];
  if (!/this\.blurOn && !this\.calm/.test(fx) || !/prefers-reduced-motion: reduce/.test(fx)) errors.push('fx.js: motion blur has to be off when the player says so, and when their system asks for less motion');
  if (!/mover\.yours = [^;]*boat\?\.group[^;]*explorer\?\.root/.test(fx)) errors.push('fx.js: you and your ship are to stay sharp (motion.js, `yours`)');
  if (!/return !cut &&/.test(blur)) errors.push('render/motion-blur.js: a frame after a cut has nothing before it to have moved from: no smear');
  // shafts: from a low sun in a sky you can see it in
  const sunset = { up: 0.08 };
  if (!(shaftsFor(sunset) > 0.99)) say('a low sun in a clear sky throws no shafts');
  for (const [name, s] of [['noon', { up: 0.8 }], ['night', { up: -0.2 }], ['under cloud', { ...sunset, overcast: 1 }], ['a storm', { ...sunset, storm: 1 }], ['ashfall', { ...sunset, ash: 1 }], ['fog', { ...sunset, fog: 0.2 }], ['under water', { ...sunset, fixed: 'under' }], ['the studio', { ...sunset, fixed: 'studio' }]])
    if (shaftsFor(s) !== 0) say(`${name}: there are shafts of light (${shaftsFor(s).toFixed(2)})`);
  for (let up = -0.3, was = 0; up < 1; up += 0.01) { const k = shaftsFor({ up }); if (Math.abs(k - was) > 0.35) say(`the shafts jump as the sun is at ${up.toFixed(2)}`); was = k; }
  if (SHAFTS.low[3] > 0.2) say(`there are shafts with the sun as high as ${SHAFTS.low[3]}: the open sky beside it is too dim by then to be told from a hidden one, and they veil the ship`);
  if (SHAFTS.strength > 0.7 || SHAFTS.off > SHAFTS.round) say('the shafts are too strong, or thrown by a sun too far out of the picture for its sky to be in it');
  if (!/#ifdef SHAFTS\n\s+c = withShafts/.test(source[join(SRC, 'render', 'finish.js')])) errors.push('render/finish.js: the shafts must not be compiled where a setting has none');
  // a soft background: nothing near is touched, and only the creator and the bench may ask
  for (const at of Object.keys(SOFT.radius)) {
    const [from, whole] = SOFT[at], S = { from, whole, k: 1 };
    if (softAt(from, S) !== 0 || softAt(whole, S) !== 1 || softAt(from * 0.5, S) !== 0 || softAt(whole, { ...S, k: 0 }) !== 0) say(`${at}: what is nearer than ${from} m is to stay sharp, and what is past ${whole} m as soft as it gets`);
    if (SOFT.radius[at] > 8) say(`${at}: the background is spread ${SOFT.radius[at]} pixels: fainter`);
  }
  const ask = files.filter((f) => !f.startsWith(GALLERY) && /\bsoft(?: =|:) [^;,]*\{ at:/.test(source[f])).map((f) => relative(SRC, f).split(sep).join('/')).sort();
  if (ask.join() !== 'ashore/town-bench.js,creator.js') errors.push(`a soft background is asked for by ${ask.join(', ')}: only the creator and a town's bench may, never play`);
}

/** High's drawn size while frames run slow (render/pace.js), played on made-up machines. */
async function pacing(errors, TIERS) {
  const { PACE, Pace, sizesOf, steady } = await load('render/pace.js'), places = Number(source[join(SRC, 'render', 'taa.js')].match(/JITTERS = (\d+)/)?.[1]);
  const say = (t) => errors.push(`render/pace.js: ${t}`), H = TIERS.high;
  for (const [q, T] of Object.entries(TIERS)) if ((T.least !== undefined) !== (q === 'high')) errors.push(`render/tiers.js: ${q} ${T.least ? 'has' : 'has no'} \`least\`: High follows the frame rate, and nothing else does`);
  if (H.least < 0.6 || H.least >= H.draw || !(places >= 16)) errors.push(`render/tiers.js: High goes down to ${H.least}: TAA fills in from 0.6 and up`);
  const sizes = sizesOf(H.draw, H.least);
  if (sizes[0] !== H.draw || Math.abs(sizes[sizes.length - 1] - H.least) > 1e-6 || sizes.some((s, i) => i && !(sizes[i - 1] - s <= 0.0501 && sizes[i - 1] > s))) say(`High's sizes are ${sizes.join(', ')}: from ${H.draw} to ${H.least}, a twentieth at a time`);
  // A machine: a frame takes \`page\` ms of the page's own work and \`px\` ms of drawing at the whole size (both may change with the time), and is shown at the screen's next beat.
  const run = (P, { hz = 60, page = 2, px = 8, where = () => 'sea', odd = () => 0 }, seconds) => {
    const at = (v, t) => (typeof v === 'function' ? v(t) : v) / 1000, beat = 1 / hz, log = [];
    let t = 0, done = 0, shown = 0, size = P.draw;
    while (t < seconds) {
      const cost = Math.max(at(page, t), 1e-4) + at(px, t) * (size / H.draw) ** 2 + odd(t) / 1000;
      done = Math.max(done, shown - beat) + cost; // (one picture may wait while the next is drawn)
      const next = Math.max(shown + beat, Math.ceil(done / beat - 1e-6) * beat), dt = next - shown;
      shown = t = next;
      const was = size;
      size = P.frame(dt, where(t));
      if (size !== was) log.push({ t, size, up: size > was });
    }
    return { log, size, least: Math.min(H.draw, ...log.map((l) => l.size)) };
  };
  const fresh = () => new Pace(H.draw, H.least), turns = (log) => log.filter((l, i) => i && l.up !== log[i - 1].up).length;
  // quick enough, on any screen: never touched
  for (const hz of [60, 75, 90, 120, 144, 165]) for (const px of [3, 10, 13]) if (run(fresh(), { hz, px }, 120).log.length) say(`a machine that takes ${px + 2} ms a frame is slowed for on a screen of ${hz} Hz`);
  // too slow at the whole size and quick enough smaller: down within ten seconds, and in ten minutes few tries, further and further apart
  for (const hz of [60, 75, 120, 144]) for (const px of [17.5, 19, 21, 23]) {
    const { log, size, least } = run(fresh(), { hz, px }, 600), ups = log.filter((l) => l.up);
    if (!log.length || log[0].t > 10 || !(least < H.draw)) say(`${px + 2} ms a frame at ${hz} Hz: no smaller after ${log[0]?.t.toFixed(0) ?? 600} s`);
    if (ups.length > 7) say(`${px + 2} ms a frame at ${hz} Hz: tried a larger size ${ups.length} times in ten minutes: that is hunting`);
    const late = log.filter((l) => l.t > 300);
    if (turns(late) > 4) say(`${px + 2} ms a frame at ${hz} Hz: still going up and down after five minutes (${late.length} changes)`);
    if (log.length && size === H.draw && !late.length) say(`${px + 2} ms a frame at ${hz} Hz: left at the whole size, and slow`);
  }
  // nowhere near: down to the least, and there it stays
  { const { log, size } = run(fresh(), { px: 45 }, 300); if (size !== H.least || log.some((l) => l.up) || log[log.length - 1].t > 15) say(`a machine that takes 47 ms a frame ends at ${size} after ${log.length} changes: the least, within 15 s, and no tries up`); }
  // a slow stretch that ends: back at the whole size in a minute and a half or so, a step at a time, and once
  { const { log, size } = run(fresh(), { px: (t) => (t < 40 ? 26 : 8) }, 200), last = log[log.length - 1];
    if (size !== H.draw || turns(log) !== 1 || last.t > 40 + 100 || last.t < 40 + PACE.calm * (sizes.length - 1)) say(`after a slow stretch it is at ${size}, ${last?.t.toFixed(0)} s in, having turned ${turns(log)} times`); }
  // another place is another matter: the long wait is forgotten
  { const P = fresh(); run(P, { px: 23 }, 400); const waited = P.wait; P.frame(1 / 60, 'ashore'); if (!(waited > PACE.calm) || P.wait !== PACE.calm) say('a new scene should be tried as if nothing had been learnt'); }
  // nothing to do with drawing: a slow screen, or a page busy with other work. A dip at most, then the whole size, seldom tried again
  for (const [name, m] of [['a screen of 30 Hz', { hz: 30, px: 5 }], ['a screen of 50 Hz', { hz: 50, px: 5 }], ['a page that is busy for 30 ms a frame', { page: 30, px: 3 }]]) {
    const { log, size } = run(fresh(), m, 900); let small = 0;
    for (let i = 0; i < log.length; i++) if (log[i].size < H.draw) small += (log[i + 1]?.t ?? 900) - log[i].t;
    if (size !== H.draw || small > 45) say(`${name}: ${small.toFixed(0)} s of fifteen minutes were spent at a smaller size, for nothing`);
  }
  // …and what is slow for the drawing of it is still seen after that
  { const { size } = run(fresh(), { page: (t) => (t < 60 ? 30 : 2), px: (t) => (t < 60 ? 3 : t < 90 ? 8 : 22) }, 160); if (size === H.draw) say('after a page that was busy, a slow graphics card goes unnoticed'); }
  // hitches, a hidden tab, a level being built, a cut
  const still = (name, m, seconds = 120) => { const { log } = run(fresh(), m, seconds); if (log.length) say(`${name} counts as slow`); };
  let k = 0;
  still('a long frame every second or so', { odd: () => (++k % 55 === 0 ? 180 : 0) });
  still('a stretch of long frames as an island is built', { odd: (t) => (t % 20 < 1.2 ? 70 : 0) });
  still('a tab that comes back every few seconds', { odd: (t) => (t % 6 < 0.05 ? 900 : 0) });
  still('a slow second after each cut', { where: (t) => Math.floor(t / 8), px: (t) => (t % 8 < 2.4 ? 26 : 8) });
  { const P = fresh(); for (let i = 0; i < 400; i++) P.frame(i % 2 ? 1 : 0.7, 'sea'); if (P.draw !== H.draw) say('a hidden tab, with a frame a second, counts as slow'); }
  if (Math.abs(steady([...Array(40).fill(1 / 60), 0.3]) - 1 / 60) > 1e-9 || !(steady([...Array(20).fill(1 / 60), ...Array(5).fill(1 / 30)]) > 1.15 / 60)) say('a hitch is to be left out of the mean, and every fifth frame a beat late is not a hitch');
  // and only the running game is judged: nothing drawn by hand, no single picture, no timing
  const main = source[join(SRC, 'main.js')], fx = source[join(SRC, 'fx.js')], bench = source[join(SRC, 'debug.js')] + source[join(SRC, 'debug-render.js')];
  if ((main.match(/fx\.keepPace\(/g) || []).length !== 1) errors.push('main.js: the loop tells fx.js how long each frame took, once (fx.keepPace)');
  for (const f of files) if (f !== join(SRC, 'main.js') && /\.keepPace\(/.test(source[f]) && !/debug/.test(f)) errors.push(`${rel(f)}: only the running game's own loop may say how long a frame took`);
  if (!/const back = this\.atWhole\(\);\s+try \{ this\.pipeline\.settle/.test(fx)) errors.push("fx.js: a single picture is drawn at the setting's own size (settle, atWhole)");
  if ((bench.match(/fx\.atWhole\(\)/g) || []).length < 3) errors.push("debug.js, debug-render.js: bench(), passes() and views() are timed at the setting's own size (fx.atWhole)");
  return `High drawn at ${sizes.map((s) => `${Math.round(s * 100)}%`).join(', ')}`;
}

export default async function render() {
  const errors = [];
  const { TIERS, EFFECTS, tierOf, nextQuality } = await load('render/tiers.js');
  const names = Object.keys(TIERS), low = TIERS.low, high = TIERS.high;
  if (names.join() !== 'low,medium,high,ultra') errors.push(`render/tiers.js: the settings are ${names.join(', ')} (saves hold low and high: neither may go)`);
  if (low.effects.length || low.pixels.desktop !== 1 || low.pixels.touch !== 1) errors.push('render/tiers.js: Low must stay as it is: no effects, one pixel for each of the screen\'s');
  for (const [q, T] of Object.entries(TIERS)) for (const e of T.effects) if (!EFFECTS.includes(e)) errors.push(`render/tiers.js: ${q} asks for "${e}", which is no effect`);
  for (const q of [undefined, 'best', 'toString']) if (tierOf(q) !== high) errors.push(`render/tiers.js: a save with quality ${q} should get High`);
  const offered = names.filter((q) => TIERS[q].offered), round = [];
  for (let q = 'low', k = 0; k < offered.length; k++) round.push(q = nextQuality(q));
  if (!low.offered || !high.offered || [...round].sort().join() !== [...offered].sort().join()) errors.push(`render/tiers.js: the pause menu goes round ${round.join(', ')}, and ${offered.join(', ')} are offered`);
  for (const q of names) if (!TIERS[nextQuality(q)].offered) errors.push(`render/tiers.js: from ${q} the menu goes to ${nextQuality(q)}, which isn't offered`);
  if (low.draw !== 1) errors.push('render/tiers.js: Low draws at the size of the canvas');
  for (const [q, T] of Object.entries(TIERS)) {
    if (!(T.draw >= 0.5 && T.draw <= 1)) errors.push(`render/tiers.js: ${q} draws at ${T.draw} of the canvas (0.5 to 1)`);
    if (T.effects.includes('taa') && T.effects.includes('smaa')) errors.push(`render/tiers.js: ${q} has both TAA and SMAA: the one replaces the other`);
  }
  const fx = source[join(SRC, 'fx.js')] + source[join(SRC, 'render', 'pipeline.js')] + source[join(SRC, 'render', 'finish.js')];
  for (const e of EFFECTS) if (!new RegExp(`\\bf\\.${e}\\b|\\{[^}]*\\b${e}\\b[^}]*\\}\\) \\{`).test(fx)) errors.push(`fx.js, render/pipeline.js: nothing asks for the effect "${e}"`);

  // what the sea mirrors (render/sea-mirror.js): nothing on Low, no lamp's reflection blooms, and a picture of what stands over the water only where the sea mirrors at all, and a small one
  const mirror = source[join(SRC, 'render', 'sea-mirror.js')], most = Number(mirror.match(/^  most: ([\d.]+),/m)?.[1]), sea = source[join(SRC, 'ocean.js')], { BLOOM } = await load('render/look.js');
  if (!(most > 0.9 && most < BLOOM.from)) errors.push(`render/sea-mirror.js: what the sea mirrors may come to ${most}, and bloom starts at ${BLOOM.from}: only lights glow`);
  for (const [q, T] of Object.entries(TIERS)) if (T.mirrored && !(T.effects.includes('mirror') && T.mirrored >= 256 && T.mirrored <= 1024)) errors.push(`render/tiers.js: ${q} draws what stands over the water ${T.mirrored} pixels across: the sea has to have the effect "mirror" to show it, and the cost is a second picture of the scene`);
  if (!/material\.defines\.LOW_Q\) return;/.test(mirror) || !/#ifdef SEA_MIRROR\n  lit = seaMirror\(.*\n#else\n  lit = mix\(lit, uSkyColor \* 0\.9, clamp\(F, 0\.0, 1\.0\) \* 0\.24\);\n#endif/.test(sea)) errors.push('ocean.js, render/sea-mirror.js: on Low the sea takes the horizon\'s one colour, as it always did, and none of the mirror is compiled');

  const file = 'tools/render-kinds.json', K = JSON.parse(readFileSync(join(ROOT, file), 'utf8'));
  const made = new Set(), shaders = {}, painted = [];
  for (const f of files) {
    if (f.startsWith(GALLERY)) continue;
    const text = source[f], name = relative(SRC, f).split(sep).join('/');
    for (const m of text.matchAll(/new THREE\.(\w+Material)\b/g)) { made.add(m[1]); if (!K.materials[m[1]]) errors.push(`${rel(f)}:${lineOf(text, m.index)}: a ${m[1]}, a kind the renderer has no answer for: use another, or say in docs/rendering-plan.md what light, air and TAA do with it and add it to ${file}`); }
    for (const m of text.matchAll(/quality\s*[!=]==\s*'(\w+)'/g)) if (m[1] !== 'low') errors.push(`${rel(f)}:${lineOf(text, m.index)}: asks whether quality is "${m[1]}": ask render/tiers.js, or whether it is 'low'`);
    if (/colorWrite: false/.test(text) && !/\bunseen\(/.test(text)) errors.push(`${rel(f)}: a material with colorWrite: false opens alpha for what is drawn after it, and TAA reads alpha: wrap its mesh in unseen() (render/drawing.js)`);
    const own = (text.match(/new THREE\.ShaderMaterial\b/g) || []).length;
    if (own) shaders[name] = { makes: own, sharedAir: text.includes('#include <fog_fragment>') };
    if (text.includes("setAttribute('color'") && !/\b(made|madeOf|dress|paints|townGeometry)\(|'aSurf'|\blandPart\b/.test(text)) painted.push(name); // (one that says what its shapes are made of is done)
  }
  for (const k of Object.keys(K.materials)) if (!made.has(k)) errors.push(`${file}: nothing makes a ${k} any more: take it out`);
  for (const f of new Set([...Object.keys(shaders), ...Object.keys(K.shaders)])) {
    const is = JSON.stringify(shaders[f] || null), was = JSON.stringify(K.shaders[f] || null);
    if (is !== was) errors.push(`src/${f}: its own shaders are ${is}, and ${file} has ${was}: bring the list up to date, and see that the air reaches a new one`);
  }
  for (const f of painted) if (!(K.plain[f]?.length > 40)) errors.push(`src/${f}: colours shapes by hand and says of none of them what they are made of: say it (made.js, dress.js, land-surfaces.js), or say in \`plain\` in ${file} why plain is right`);
  for (const f of Object.keys(K.plain)) if (!painted.includes(f)) errors.push(`${file}: src/${f} colours no shapes by hand any more, or says what they are made of: take it out of \`plain\``);
  const look = await finish(errors);
  // debug.views(): the islands its fixed views are of are in the world by those names
  const { world } = await realWorld(), views = source[join(SRC, 'debug-render.js')];
  const places = [...views.matchAll(/(?:atSea|api\.ashore|api\.town)\('([^']+)'/g)].map((m) => m[1]);
  if (places.length < 8) errors.push('debug-render.js: its fixed views can no longer be read (update this check)');
  await skyLight(errors);
  await touching(errors, TIERS);
  await lens(errors, TIERS);
  const made25 = await surfaces(errors), paced = await pacing(errors, TIERS);
  for (const p of new Set(places)) if (!world.islands.some((I) => I.name === p)) errors.push(`debug-render.js: a fixed view is of "${p}", and no island is called that`);
  return { errors, note: `${names.length} settings (${offered.join(' and ')} on the menu); ${made.size} kinds of material, ${Object.keys(shaders).length} files with shaders of their own (${Object.values(shaders).filter((x) => x.sharedAir).length} in the shared air); what everything is made of said, or why it is plain (${painted.length} files); ${made25}; ${paced}; ${look}` };
}
