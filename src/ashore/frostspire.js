// Frostspire as a walkable level: the fifth and last landmark level,
// hand-built like the other four, and made of cold islands' mechanics: ice
// that slides (anything tagged 'ice') and gusts of wind (hazards.js), high up.
// frostspire-layout.js decides where everything stands (and is checked in
// Node); this file assembles it: the shingle beach and the glacier, the
// spire and the ledges round it, the balcony and the shoulder, the summit,
// the bridge of ice and the Tooth, the ice slide off the summit (ridden
// by slide.js), and the avalanche's trough round the mountain (Phase 19: going
// off the top is a run, run.js, chased by the snow; the cornice on the
// summit's rim lets go as you go). The look is frostspire-art.js (and
// cold-art.js); the pool's ice, the pennants, the gusts' streaks and the
// falling snow are cold-life.js, as on generated cold islands.
//
// Like the last three it doesn't turn to face your ship: the rowboat always
// comes in on the beach at the glacier's snout. The story lives here too:
// the note on grandfather's sledge, Journal VII in a block of ice on the
// summit, the view from the shoulder and his cairn.
// Follows the level contract in shapes.js, plus:
//   spots: { note, journal, looks }   story interactions ({ x, y, z, r } and their wording; looks show a line)
//   syncStory({ journal })            show the journal in the ice while it waits to be found
//   update(dt, t, { pos, eye, night, hazards })  the pennants, the wind's streaks and the snow in the air;
//                                     the ice slide thins to a ghost while it is between the eye and you
//   slide                             the ice slide off the summit (slide.js): got on anywhere but the top, a plain
//                                     ride to the fall's foot (its `end`); it has no mouth of its own here
//   run                               the avalanche (run.js, run-play.js): off the tongue and down the fall, then
//                                     round the mountain to the horns. `back`: where you are dug out (the summit's
//                                     lantern); `rearm`: the run is put back (the cornice on the rim) once you are this
//                                     high again; `shut`: until you have stood on the summit, and again once you are
//                                     below this, the run is snowed in; `ground`: the ground with no snow over it
//   snowIn(k, lies)                   the trough snowed in, `k` of the way (0-1): the ground you see and walk on. `lies`
//                                     (run.js, runSnow): what stands in the trough is solid only while it shows
//   keepsake                          the parka, the first time out between the horns (run-play.js)
//   gusts                             what hazards.js runs on
//   hubs                              where the camera orbits: the spire, and the Tooth
//   altitude: { base, top }           how high the climb runs, for the music (the summit is its peak)
//   fallBack: { drop, below, safe, down }  a long fall puts you back at your last lantern
//       (ashore.js); the balcony's, the shoulder's, the summit's and the Tooth's lanterns offer to climb down
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { propMaterial, thinOutline, PROPS } from '../props.js';
import { toonGradient, toonMaterial } from '../toon.js';
import { mulberry32, noise2, TAU } from '../util.js';
import { rowboatStakeParts } from './rowboat-art.js';
import { buildFrostspireLayout, frostGrid, snowedGrid, groundH, groundOn, FROST } from './frostspire-layout.js';
import { pieceArt, spireParts, toothParts, campParts, highCampParts, caveParts, ropeParts, blockParts, journalParts, hollowParts, slideParts, groundColour, groundMade, corniceParts, crackParts, CORNICE, MADE } from './frostspire-art.js';
import { dress, onCliffs } from '../dress.js';
import { buildColdLife } from './cold-life.js';
import { LINES } from '../story-text.js';
import { slideBetween } from './slide.js';

function merged(parts) {
  const g = mergeGeometries(dress(parts, MADE));
  for (const p of parts) p.dispose();
  g.computeBoundingSphere();
  return g;
}

// ------------------------------------------------------------------ ground
let terrainMat = null;
/** The ground, by the grid you walk on (frostspire-layout.js, groundH): `hs` its heights. */
function terrainGeometry(hs) {
  const { E, S, n, tags } = frostGrid();
  const pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), made = [], c = new THREE.Color();
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, x = -E + i * S, z = -E + j * S, h = hs[k];
    pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
    const hx = hs[j * n + Math.min(n - 1, i + 1)] - hs[j * n + Math.max(0, i - 1)];
    const hz = hs[Math.min(n - 1, j + 1) * n + i] - hs[Math.max(0, j - 1) * n + i];
    groundColour(c, x, z, h, Math.hypot(hx, hz) / (2 * S), tags[k]);
    made[k] = groundMade(h, tags[k]);
    const v = 1 + noise2(x * 0.4, z * 0.4, 9) * 0.02;
    col[k * 3] = c.r * v; col[k * 3 + 1] = c.g * v; col[k * 3 + 2] = c.b * v;
  }
  const idx = [];
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, cc = a + n, d = cc + 1;
    if (hs[a] < -3.5 && hs[b] < -3.5 && hs[cc] < -3.5 && hs[d] < -3.5) continue;
    idx.push(a, cc, b, b, cc, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  dress([g], (i) => made[i], 0);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

/**
 * The ground, drawn and walked on: { mesh, groundAt, snowIn(k) }. `snowIn`: the avalanche's trough under snow, `k` of
 * the way (0: cut as the run has it, 1: level from bank to bank), for the eye and the feet alike.
 */
function terrain() {
  const cut = frostGrid().hs, full = snowedGrid(), g = terrainGeometry(cut), over = terrainGeometry(full), live = cut.slice();
  // (what the snow moves: its own points, and the shading of those beside them)
  const both = ['position', 'normal', 'color'].map((name) => { const a = g.attributes[name]; return { a, from: a.array.slice(), to: over.attributes[name].array }; });
  over.dispose();
  const moved = [];
  for (let i = 0; i < cut.length; i++) if (both.some(({ from, to }) => [0, 1, 2].some((j) => Math.abs(from[i * 3 + j] - to[i * 3 + j]) > 1e-6))) moved.push(i);
  terrainMat ||= toonMaterial({ vertexColors: true, gradientMap: toonGradient() }, { rim: false });
  const mesh = new THREE.Mesh(g, terrainMat);
  mesh.name = 'frostspire:ground';
  let was = 0;
  return {
    mesh,
    groundAt: (x, z) => groundOn(x, z, live),
    snowIn(k) {
      if (k === was) return;
      was = k;
      for (const i of moved) {
        live[i] = cut[i] + (full[i] - cut[i]) * k;
        for (const { a, from, to } of both) for (let j = i * 3; j < i * 3 + 3; j++) a.array[j] = from[j] + (to[j] - from[j]) * k;
      }
      for (const { a } of both) a.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------- decor
/** Snow pines and snowy boulders on the snow round the spire, and ice standing off the shore. */
function buildDecor(L, group, colliders, quality) {
  const rng = mulberry32(4411), low = quality === 'low';
  const buckets = {};
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const put = (type, x, y, z, s, sy = s * (0.85 + rng() * 0.3)) => {
    q.setFromAxisAngle(up, rng() * TAU);
    m.compose(v.set(x, y, z), q, sc.set(s, sy, s));
    (buckets[type] ||= []).push(m.clone());
  };
  const stood = [];
  for (let n = 0, done = 0; n < 1600 && done < (low ? 34 : 64); n++) {
    const a = rng() * TAU, r = 14 + rng() * 36, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!L.clear(x, z, 0.3)) continue;
    const roll = rng(), y = groundH(x, z);
    if (roll < 0.5 && r > 20) {
      if (stood.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 3.6)) continue;
      const s = 0.9 + rng() * 0.6;
      put('snowPine', x, y - 0.15, z, s);
      colliders.push({ type: 'cyl', x, z, r: 0.22 * s, y0: y - 0.5, y1: y + 3 * s, tag: 'wood' });
      stood.push([x, z]);
    } else {
      const s = 0.7 + rng() * 1.0;
      put('snowRock', x, y - 0.12, z, s);
      if (s > 1.2) colliders.push({ type: 'cyl', x, z, r: 0.55 * s, y0: y - 0.5, y1: y + 0.7 * s, tag: 'stone' });
    }
    done++;
  }
  // ice standing in the sea, clear of where the rowboat lands
  for (let k = 0; k < (low ? 7 : 12); k++) {
    const a = FROST.south + 0.7 + (k / 12) * (TAU - 1.4) + (rng() - 0.5) * 0.25, r = L.shoreR(a) + 6 + rng() * 9, s = 2.2 + rng() * 2.6;
    put('snowRock', Math.cos(a) * r, -0.6, Math.sin(a) * r, s, s * (1.3 + rng() * 1.2));
  }
  const made = [];
  for (const [type, mats] of Object.entries(buckets)) {
    if (!PROPS[type]) continue;
    for (const mat of [propMaterial, thinOutline]) {
      const mesh = new THREE.InstancedMesh(PROPS[type], mat, mats.length);
      mats.forEach((mm, i) => mesh.setMatrixAt(i, mm));
      mesh.computeBoundingSphere();
      group.add(mesh);
      made.push(mesh);
    }
  }
  return made;
}

// ------------------------------------------------------------------- level
/** Where the snow digs you out: at the summit's lantern, facing the tongue. */
function summitBack(L) {
  const c = L.checkpoints.find((q) => q.id === 'summit'), M = L.run.mouth;
  return { x: c.x, y: c.y, z: c.z, yaw: Math.atan2(M.x - c.x, M.z - c.z) };
}

/** Build the walkable Frostspire for island I. opts: { quality }. */
export function buildFrostspireLevel(I, opts = {}) {
  const L = buildFrostspireLayout();
  const group = new THREE.Group();
  group.name = `ashore:${I.name || 'frostspire'}`;
  const own = [];
  const land = terrain();
  group.add(land.mesh);
  own.push(land.mesh.geometry);

  // the rock and the ice: the two towers and every piece; and the things people left
  const rockParts = dress([...spireParts(), ...toothParts(L)], onCliffs(MADE));
  for (const p of L.pieces) rockParts.push(...pieceArt(p));
  const rock = merged(rockParts);
  const fall = slideParts(L);
  const things = merged([...rowboatStakeParts(L.rowboat), ...campParts(L), ...highCampParts(L), ...caveParts(L), ...ropeParts(L), ...fall.solid]);
  own.push(rock, things);
  for (const [geo, name] of [[rock, 'frostspire:rock'], [things, 'frostspire:things']]) {
    const mesh = new THREE.Mesh(geo, propMaterial);
    mesh.name = name;
    group.add(mesh, new THREE.Mesh(geo, thinOutline));
  }
  // Journal VII in its block of clear ice, until it's found (then the hollow it left)
  const bookGeo = merged(journalParts(L)), hollowGeo = merged(hollowParts(L)), blockGeo = merged(blockParts(L));
  const iceMat = toonMaterial({ vertexColors: true, gradientMap: toonGradient(), transparent: true, opacity: 0.62, depthWrite: false });
  own.push(bookGeo, hollowGeo, blockGeo, iceMat);
  const book = new THREE.Group(), hollow = new THREE.Mesh(hollowGeo, propMaterial);
  book.add(new THREE.Mesh(bookGeo, propMaterial), new THREE.Mesh(bookGeo, thinOutline));
  book.visible = false;
  const block = new THREE.Mesh(blockGeo, iceMat);
  block.name = 'frostspire:block';
  block.renderOrder = 2;
  group.add(book, hollow, block, new THREE.Mesh(blockGeo, thinOutline));
  // the ice slide's frozen fall: see-through too, a little; and nearly clear while it stands between the eye
  // and you, so it never hides someone on a ledge behind it (update)
  const FALL = { solid: 0.86, ghost: 0.18 };
  const fallGeo = merged(fall.ice), fallMat = toonMaterial({ vertexColors: true, gradientMap: toonGradient(), transparent: true, opacity: FALL.solid });
  const head = { x: 0, y: 0, z: 0 };
  own.push(fallGeo, fallMat);
  const fallMesh = new THREE.Mesh(fallGeo, fallMat);
  fallMesh.name = 'frostspire:slide';
  fallMesh.renderOrder = 2;
  const fallEdge = new THREE.Mesh(fallGeo, thinOutline);   // (its ink goes when it thins: an outline is drawn behind its mesh, and would show through)
  group.add(fallMesh, fallEdge);

  // the cornice on the summit's rim, either side of the tongue, and the break it leaves when it goes (update)
  const corGeo = merged(corniceParts()), crackGeo = merged(crackParts());
  own.push(corGeo, crackGeo);
  const cornice = new THREE.Group(), tip = new THREE.Group(), crack = new THREE.Group();
  cornice.name = 'frostspire:cornice'; crack.name = 'frostspire:crack';
  tip.add(new THREE.Mesh(corGeo, propMaterial), new THREE.Mesh(corGeo, thinOutline));
  cornice.add(tip);
  crack.add(new THREE.Mesh(crackGeo, propMaterial));
  const rim = { x: Math.cos(L.slide.a) * CORNICE.rim, z: Math.sin(L.slide.a) * CORNICE.rim };
  for (const g of [cornice, crack]) { g.position.set(rim.x, FROST.summit, rim.z); g.rotation.y = -L.slide.a; }
  crack.visible = false;
  group.add(cornice, crack);
  const fallT = { t: -1 };

  const colliders = [...L.colliders];
  const decor = buildDecor(L, group, colliders, opts.quality);
  // what stands in the avalanche's trough (the run's art draws it) is solid while it shows, and goes at the end of the
  // list: whoever keeps the colliders sorted (collide.js, camera.js) sees by its length that they have changed
  const firm = colliders.length, solid = { open: L.troughSolids, over: L.troughSolids.filter((c) => c.horn), shut: [] };
  const snowIn = (k, lies) => {
    land.snowIn(k);
    if (colliders.length === firm + solid[lies].length) return;
    colliders.length = firm;
    colliders.push(...solid[lies]);
  };
  snowIn(1, 'shut');
  // the pool's ice, a pennant by each gust and on the cairn, the wind's streaks, the snow in the air:
  // cold-life.js, handed just what it reads of a generated island's layout
  const life = buildColdLife({ T: { Rt: 3.1, Sm: 0.7, groundAt: L.groundAt, summit: FROST.summit }, pieces: L.pieces, gusts: L.gusts, ponds: [L.pool], frozen: false, cairn: L.cairn }, opts.quality);
  group.add(life.group);

  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  return {
    group,
    colliders,
    groundAt: land.groundAt,
    groundTag: L.groundTag,
    waterY: 0,
    bounds: L.bounds,
    spawn: L.spawn,
    exit: L.exit,
    rowboat: L.rowboat, // the boat itself, which floats (rowboat.js)
    checkpoints: L.checkpoints,
    coins: L.coins,
    caches: L.caches,
    chests: L.chests.map((c) => ({ ...c, text: LINES.furHood })),
    summit: L.summit,
    flower: L.flower,   // purple saxifrage, for the book (flowers.js)
    vault: L.vault,
    spots: {
      note: { ...L.spots.note, prompt: 'Read the note on the sledge', title: 'A note on the sledge', line: LINES.frostNote, text: LINES.frostNoteText },
      journal: { ...L.spots.journal, take: 'Chip the journal out of the ice', read: "Read grandfather's last journal", look: 'Look at the block of ice', lookText: LINES.frostBlock },
      looks: L.spots.looks.map((s) => ({ ...s, line: LINES[`frost${cap(s.text)}`] })),
    },
    syncStory({ journal = false } = {}) { book.visible = journal; hollow.visible = !journal; },
    update(dt, t, { pos = null, eye = null, night = 0, hazards = null, chase = null } = {}) {
      life.update(dt, t, hazards, { pos, night });
      // the cornice: on the rim while the run waits; it lets go as you go off the top, tips out over the edge and
      // drops down the fall, leaving the break behind
      const gone = !!chase && chase !== 'idle';
      crack.visible = gone;
      if (!gone) { fallT.t = -1; cornice.visible = true; tip.position.set(0, 0, 0); tip.rotation.set(0, 0, 0); tip.scale.setScalar(1); }
      else if (fallT.t < 0) { if (chase === 'plunge' && cornice.visible) fallT.t = 0; else cornice.visible = false; }
      if (fallT.t >= 0 && cornice.visible) {
        const k = (fallT.t += dt);
        tip.rotation.z = -Math.min(1.4, 1.6 * k * k);
        tip.position.set(1.2 * k, -4.9 * k * k, 0);
        tip.scale.setScalar(Math.max(0.01, 1 - Math.max(0, k - 0.7) * 1.6));
        if (k > 1.3) cornice.visible = false;
      }
      if (pos) { head.x = pos.x; head.y = pos.y + 1.1; head.z = pos.z; }
      const hides = !!(pos && eye) && slideBetween(L.slide, eye, head, 5.5);
      fallMat.opacity += ((hides ? FALL.ghost : FALL.solid) - fallMat.opacity) * (1 - Math.exp(-9 * dt));
      fallEdge.visible = fallMat.opacity > 0.6;
    },
    // hazards (hazards.js): the gusts
    gusts: L.gusts,
    // the ice slide off the summit (slide.js rides it): no prompt of its own, since setting off from the top is the run's
    slide: { ...L.slide, mouth: null },
    // the avalanche (run.js): dug out at the summit's lantern; put back once you are on the summit again
    // (and snowed in until then, and again below the shoulder: nothing of it shows from the beach)
    run: { ...L.run, back: summitBack(L), rearm: FROST.summit - 0.5, shut: FROST.shoulder - 1, ground: L.groundAt },
    snowIn,
    keepsake: { cosmetic: 'top:parka', title: 'Out between the horns', line: 'parka' },
    hubs: L.hubs,
    altitude: L.altitude,
    fallBack: L.fallBack,
    dispose() {
      group.removeFromParent();
      for (const o of own) o.dispose();
      for (const d of decor) d.dispose();
      life.dispose();
    },
  };
}
