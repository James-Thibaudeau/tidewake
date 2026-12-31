// What the look-dev gallery can show. Each builder takes the parameters from
// the URL (all strings) and the stage to build into, and returns:
//   group      the thing itself (already added to the stage)
//   ground     'floor' | 'sea' | 'none': what it stands on
//   shoal      { x, z, r, fade }: the sea's shallows round it, for an island (optional)
//   calm       { x, z, r }: still water inside r, as the game has it in an island's moat (optional)
//   look       { y }: the height the game cameras aim at (optional)
//   face, helm, bow   { x, y, z, span }: what a close-up camera frames (optional)
//   note       a line for the caption (optional)
//   update     (dt, t, env): animate one step (optional)
//   freeze     (phase): hold a walk or run at one point of the stride (optional)
//   dispose    free what it made
//   warnings   parameters that were not understood
//
// Nothing here knows about the page: gallery/main.js owns the scene, the
// cameras and the lighting. Subjects are built by the game's own code, so what
// the gallery shows is what the game draws.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Explorer } from '../explorer.js';
import { DEFAULT_PROFILE, SLOTS, STYLES, normalizeProfile } from '../cosmetics.js';
import { SABLE_PROFILE, SABLE_LIVERY } from '../rival-text.js';
import { GRANDMA_PROFILE } from '../home-text.js';
import { CREW_PROFILES } from '../crew-text.js';
import { CREW, DECK_Y } from '../crew-rules.js';
import { Boat, pointOfSail } from '../boat.js';
import { MAX_TIER } from '../boat/parts.js';
import { LIVERY_PARTS, paintsOf, paintInfo, liveryFor } from '../paints.js';
import { PAINT_PARAMS } from './sheets.js';
import { UPGRADES, ASHORE, ASHORE_BIOMES, FAR, FIREWORKS, ERUPTION, WORLD_SEED, upgradeValue } from '../config.js';
import { FireworkSky } from '../fireworks/sky.js';
import { KINDS, SPECIALS, COLORS, makeShell, makeRocket } from '../fireworks/shells.js';
import { PROPS, initProps, propMesh, propMaterial, thinOutline } from '../props.js';
import { evenSurfaces } from '../render/surface-geo.js';
import { buildElderTree } from '../elder-tree.js';
import { glowTexture, World, IslandStreamer } from '../world.js';
import { ordinaryIsland } from '../ashore/island-moves.js';
import { buildSaltmarshFire } from '../sea-eruption.js';
import { NAMES } from '../eruption-text.js';
import { campFrame } from '../camp-layout.js';
import { layoutTown, QUAY } from '../town-layout.js';
import { PORTS, townSpec } from '../town-styles.js';
import { kit, KIT_PORTS } from './town-kit.js';
import { farSea, findPort, portNames } from './ports.js';
import { eastPlaces, EAST_PLACES } from './east-places.js';
import { nearView, nearControls, NEAR_PARAMS } from './near-view.js';
import { caveShot, CAVE_STOPS } from './cave-view.js';
import { swimShot, SWIM_STOPS } from './swim-view.js';
import { streetView, STREET_PARAMS, streetControls } from './street-view.js';
import { islandHeight, drawnHeight, SHAPED, FORMS } from '../island-forms.js';
import { buildWreckModel, wreckRocks } from '../ashore/wreck.js';
import { buildWreckSite } from '../sea-slipway.js';
import { buildGroveLevel } from '../ashore/grove.js';
import { buildGroveLayout } from '../ashore/grove-layout.js';
import { pieceArt } from '../ashore/grove-art.js';
import { buildArchwayLevel } from '../ashore/archway.js';
import { buildArchwayLayout } from '../ashore/archway-layout.js';
import { pieceArt as archwayPieceArt } from '../ashore/archway-art.js';
import { buildSeaArch, ARCH } from '../sea-arch.js';
import { buildSeaTemple, TEMPLE_SEA } from '../sea-temple.js';
import { buildSeaVolcano, VOLCANO_SEA } from '../sea-volcano.js';
import { buildSeaSpire, SPIRE_SEA } from '../sea-spire.js';
import { buildTempleLevel } from '../ashore/temple.js';
import { buildTempleLayout } from '../ashore/temple-layout.js';
import { pieceArt as templePieceArt } from '../ashore/temple-art.js';
import { buildCinderhornLevel } from '../ashore/cinderhorn.js';
import { buildCinderhornLayout, CINDER } from '../ashore/cinderhorn-layout.js';
import { pieceArt as cinderPieceArt } from '../ashore/cinderhorn-art.js';
import { buildFrostspireLevel } from '../ashore/frostspire.js';
import { buildFrostspireLayout, FROST } from '../ashore/frostspire-layout.js';
import { pieceArt as frostPieceArt } from '../ashore/frostspire-art.js';
import { buildWhale, buildDolphin, buildTurtle } from '../sea-life.js';
import { buildWaterspout, buildIceberg, buildBottle } from '../sea-wonders.js';
import { Sandbar, buildFishingBoat, buildGoat } from '../sea-castaway.js';
import { ROSTER, whoAt, whoById } from '../castaways.js';
import { buildGull, buildFish } from '../sea-ambient.js';
import { buildGhostShip } from '../ghost-model.js';
import { generateLevel } from '../ashore/levelgen.js';
import { layoutLevel } from '../ashore/modules.js';
import { PLANS, MOVES } from '../ashore/plans.js';
import { pieceParts } from '../ashore/pieces.js';
import { rowboatParts } from '../ashore/rowboat-art.js';
import { shoalOf } from '../ashore/shapes.js';
import { Critters } from '../ashore/critters.js';
import { Feel, SURFACES } from '../ashore/feel.js';
import { clamp } from '../util.js';
import { RIDGE } from '../ashore/ridge-data.js';
import { buildRidgeData, RIDGE_PLACES } from './ridge-view.js';
import { auroraView, AURORA_PLACES } from './aurora-view.js';
import { siteView, siteControls, SITE_PARAMS } from './site-view.js';
import { flowerView, FLOWER_CHOICES } from './flower-view.js';
import { pieceView, PIECE_CHOICES } from './piece-view.js';
import { surfaceView, SURFACE_CHOICES } from './surface-view.js';
import { cairnView, CAIRN_PLACES, CAIRN_PARAMS } from './cairn-view.js';
import { SET_PIECES, SEA_SCALE } from '../ashore/set-pieces.js';
import { krakenView, pacerView, KRAKEN_MOMENTS, KRAKEN_PLACES, PACER_MOMENTS, PACER_SIDES } from './rival-view.js';
import { buildRidgeLevel } from '../ashore/ridge.js';
import { avalancheView, AVALANCHE_PLACES, AVALANCHE_LEVELS } from './avalanche-view.js';
import { yetiView, YETI_PLACES } from './yeti-view.js';
import { diveView, DIVE_PLACES, DIVE_KINDS, DIVE_BANDS } from './dive-view.js';
import { buildTumbledownLevel } from '../ashore/tumbledown.js';
import { buildTumbledownLayout, TUMBLE, TIERS as TUMBLE_TIERS } from '../ashore/tumbledown-layout.js';
import { buildSaltmarshLevel } from '../ashore/saltmarsh.js';
import { buildSaltmarshLayout, SALT } from '../ashore/saltmarsh-layout.js';
import { Boulders } from '../ashore/boulders.js';
import { BoulderRun } from '../ashore/run.js';
import { buildLadders } from '../ashore/ladder-art.js';
import { buildBoulders } from '../ashore/boulder-art.js';
import { buildVines } from '../ashore/vine-art.js';
import { buildRun } from '../ashore/run-art.js';
import { buildRidgeLayout } from '../ashore/ridge-layout.js';
import { POSES } from './presets.js';

const clone = (o) => JSON.parse(JSON.stringify(o));
const int = (v, d = 0) => (Number.isFinite(parseInt(v, 10)) ? parseInt(v, 10) : d);
const num = (v, d = 0) => (Number.isFinite(parseFloat(v)) ? parseFloat(v) : d);

// ------------------------------------------------------------- the explorer
/**
 * An appearance profile from URL parameters: `profile=sable` (or `grandma`, or one of his old crew: `hattie`) to start from
 * Sable, then a style per slot (`top=coat`), a colour per slot
 * (`topColor=crimson`), and `shirt`, `skin`, `head`, `eyeColor`, `eyeShape`,
 * `hairColor`, `blush`, `freckles`. Unknown ids are reported, not guessed.
 */
export function profileFrom(q, warnings = []) {
  const p = clone(q.profile === 'sable' ? SABLE_PROFILE : q.profile === 'grandma' ? GRANDMA_PROFILE : CREW_PROFILES[q.profile] || DEFAULT_PROFILE);
  const asked = [];
  const set = (obj, key, value, label) => { if (value != null) { obj[key] = value; asked.push([label, value]); } };
  for (const slot of SLOTS) {
    set(p[slot], 'style', q[slot], slot);
    set(p[slot], 'color', q[slot + 'Color'], slot + 'Color');
  }
  set(p.top, 'shirt', q.shirt, 'shirt');
  set(p, 'skin', q.skin, 'skin');
  set(p, 'head', q.head, 'head');
  set(p.eyes, 'color', q.eyeColor, 'eyeColor');
  set(p.eyes, 'shape', q.eyeShape, 'eyeShape');
  if (q.blush != null) p.face.blush = q.blush !== '0';
  if (q.freckles != null) p.face.freckles = q.freckles !== '0';
  const out = normalizeProfile(p);
  // normalizeProfile swaps anything it doesn't know for the default: say so
  const got = { ...Object.fromEntries(SLOTS.flatMap((s) => [[s, out[s].style], [s + 'Color', out[s].color]])),
    shirt: out.top.shirt, skin: out.skin, head: out.head, eyeColor: out.eyes.color, eyeShape: out.eyes.shape };
  for (const [label, value] of asked) if (got[label] !== value) warnings.push(`${label}=${value} is not a known id (showing ${got[label]})`);
  return out;
}

// `dust=jump|land|turn` holds the dust of a take-off, a landing (at 12 m/s)
// or a sharp turn at a run (ashore/feel.js) at its feet, `age` s after it
// (default 0.12), off ground tagged `surface` (default sand). They face +z.
const DUST = ['jump', 'land', 'turn'];
function dustAt(q, warnings) {
  if (!q.dust) return null;
  if (!DUST.includes(q.dust)) { warnings.push(`dust=${q.dust} is not one of ${DUST.join(', ')}`); return null; }
  const tag = q.surface || 'sand';
  if (!SURFACES.includes(tag)) warnings.push(`surface=${tag} is not one of ${SURFACES.join(', ')}`);
  const feel = new Feel();
  if (q.dust === 'jump') feel.takeOff(0, 0, 0, tag, 0, 4);
  else if (q.dust === 'land') feel.landing(0, 0, 0, tag, 12);
  else feel.skid(0, 0, 0, tag, 0, 6.5);
  const age = clamp(num(q.age, 0.12), 0, 2);
  for (let t = 0; t < age - 1e-6; t += 1 / 60) feel.step(Math.min(1 / 60, age - t));
  feel.step(0);
  return feel;
}

function outfit(q, stage) {
  const warnings = [];
  const ex = new Explorer(profileFrom(q, warnings));
  ex.setPose('ground');
  stage.add(ex.root);
  const dust = dustAt(q, warnings);
  if (dust) stage.add(dust.mesh);
  if (q.pose && !POSES[q.pose]) warnings.push(`pose=${q.pose} is not a pose (${Object.keys(POSES).join(', ')})`);
  const pose = POSES[q.pose] || POSES.stand;
  const ctx = { ...pose, lookRel: 0, windRel: num(q.windRel, 0), windStrength: num(q.wind, 0.85) }; // lookRel: no idle glances
  const air = pose.grounded === false ? 0.45 : 0; // held off the floor so a jump reads as one
  return {
    group: ex.root, ground: 'floor', warnings, explorer: ex,
    look: { y: 0.95 },
    face: { y: 1.64, span: 1.15 },
    chest: { y: 1.16, span: 1.05 },
    throat: { y: 1.29, span: 0.5 },
    update(dt, t) { ex.root.position.y = air; ex.update(dt, t, ctx); },
    freeze(phase) { ex.gait = phase; ex.update(1e-4, num(q.flutter, 0), ctx); },
    dispose() { ex.dispose(); dust?.dispose(); },
  };
}

// ----------------------------------------------------------------- the ship
// `tier` sets every upgrade at once; a key of its own (`hull=5`) overrides it.
// `hull=his` is grandfather's ship (boat/his-ship.js) on those upgrades.
// `canvas` is how much sail is up (0 furled, 1 reefed, 2 full), `anchor` the
// refit tier (0-4, or `none`), `livery=redwing` is Sable's ship, `crew=0`
// hides the explorer, `aboard=all` (or `aboard=hattie,pip`) stands his old crew on
// the deck where crew.js puts them, and the outfit parameters dress them. The paint yard's
// choices (paints.js) each have a parameter of their own (PAINT_PARAMS):
// `hullPaint=harborBlue&cloth=striped&emblem=owl&figurehead=mermaid`.
function ship(q, stage) {
  const warnings = [];
  const redwing = q.livery === 'redwing';
  if (q.livery && !redwing) warnings.push(`livery=${q.livery} is not a livery (redwing)`);
  const painted = {};
  for (const [key, part] of Object.entries(PAINT_PARAMS)) {
    if (!q[key]) continue;
    const kind = LIVERY_PARTS.find((p) => p.id === part).kind;
    if (paintInfo(kind, q[key])) painted[part] = q[key];
    else warnings.push(`${key}=${q[key]} is not a ${kind} (${paintsOf(kind).map((p) => p.id).join(', ')})`);
  }
  const livery = redwing ? SABLE_LIVERY : liveryFor(painted);
  const boat = new Boat(stage, redwing ? { npc: true, profile: SABLE_PROFILE, livery } : { livery });
  if (q.hull === 'his') boat.ship = 'his';
  if (!redwing) boat.explorer.setAppearance(profileFrom(q, warnings));
  const tier = clamp(int(q.tier, 0), 0, MAX_TIER);
  const levels = {};
  for (const U of UPGRADES) levels[U.key] = clamp(int(q[U.key], tier), 0, MAX_TIER);
  const values = Object.fromEntries(UPGRADES.map((U) => [U.key, upgradeValue(levels, U.key)]));
  boat.applyUpgrades(levels, values);
  if (q.anchor === 'none') boat.setAnchor('none');
  else { boat.setAnchorTier(clamp(int(q.anchor, 0), 0, 4)); boat.setAnchor(q.anchor === 'down' ? 'down' : 'stowed'); }
  boat.setCharacterVisible(q.crew !== '0');
  // his old crew on the deck (crew.js onDeck), looking where they look
  const aboard = q.aboard === 'all' ? CREW : CREW.filter((M) => (q.aboard || '').split(',').includes(M.id));
  if (q.aboard && q.aboard !== 'all') for (const id of q.aboard.split(',')) if (!CREW.some((M) => M.id === id)) warnings.push(`aboard=${id} is not one of the crew (${CREW.map((M) => M.id).join(', ')})`);
  const crew = aboard.map((M) => {
    const ex = new Explorer(CREW_PROFILES[M.id]), k = boat.sizeScale;
    ex.setPose('ground');
    ex.root.position.set(M.deck.x * k, DECK_Y * k, M.deck.z * k);
    ex.root.rotation.y = M.deck.face;
    boat.group.add(ex.root);
    return ex;
  });
  boat.place(0, 0, 0);
  boat.lookYaw = 0; // eyes ahead: no idle glances
  boat.sailLevel = clamp(int(q.canvas, 2), 0, 2);
  boat.sailVis = [0.06, 0.55, 1][boat.sailLevel]; // already set, not easing up
  const wind = { angle: 0, strength: num(q.wind, 0.85) };
  const ex = boat.explorer.root.position;
  return {
    group: boat.group, ground: 'sea', warnings, boat,
    look: { y: 3.5 },
    helm: { x: ex.x, y: ex.y + 1.1, z: ex.z, span: 3.2 },
    bow: { x: 0.8 * boat.sizeScale, y: 0.75 * boat.sizeScale, z: 2.7 * boat.sizeScale, span: 4.6 * boat.sizeScale },
    stem: { y: 0.95 * boat.sizeScale, z: 4.0 * boat.sizeScale, span: 2.4 * boat.sizeScale },
    stern: { y: 1.5 * boat.sizeScale, z: -3.3 * boat.sizeScale, span: 5.6 * boat.sizeScale },
    waist: { y: 1.2 * boat.sizeScale, z: 0, span: 11 * boat.sizeScale },
    masthead: { y: (boat.mastTop.y - 0.8) * boat.sizeScale, z: (0.9 + 1.3) * boat.sizeScale, span: 4.2 * boat.sizeScale },
    update(dt, t, env) {
      // a steady beam reach: the wind over the port side, sails drawing
      boat.relWind = num(q.windRel, 1.8);
      boat.efficiency = pointOfSail(boat.relWind);
      boat.wakeMat.uniforms.uLight.value.copy(env.light);
      boat.animate(dt, t, wind, 1, env.night, values);
      for (const ex of crew) ex.update(dt, t, { footSpeed: 0, grounded: true, vy: 0, turn: 0 });
    },
    dispose() { for (const ex of crew) ex.dispose(); boat.dispose(); },
  };
}

// --------------------------------------------------------------- still life
/** One mesh and its ink outline from a list of parts, the way levels are built. */
function inkedParts(parts) {
  const geo = mergeGeometries(evenSurfaces(parts));
  for (const p of parts) p.dispose();
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, propMaterial), new THREE.Mesh(geo, thinOutline));
  return { group: g, geo };
}

function prop(q, stage) {
  initProps();
  const warnings = [];
  let id = q.id || 'palm';
  if (!PROPS[id]) { warnings.push(`id=${id} is not a prop (${Object.keys(PROPS).join(', ')})`); id = 'palm'; }
  const group = propMesh(id);
  stage.add(group);
  return { group, ground: 'floor', warnings, dispose() {} };
}

// The rowboat every ashore level draws up on its beach, bow (+x) towards the sea.
function rowboat(q, stage) {
  initProps();
  const { group } = inkedParts(rowboatParts({ x: 0, y: 0, z: 0, rot: 0 }));
  stage.add(group);
  return { group, ground: 'floor', warnings: [], dispose() { group.children[0].geometry.dispose(); } };
}

function tree(q, stage) {
  initProps();
  const T = buildElderTree({ ground: () => 0, glowMap: glowTexture() });
  stage.add(T.group);
  return {
    group: T.group, ground: 'floor', warnings: [],
    update(dt, t, env) { T.update(t, env.night); },
    dispose() { T.group.traverse((o) => o.geometry?.dispose()); },
  };
}

// Grandfather's wreck; `raised=1` the rock once she is raised (restore.js): her rocks, the buoy where she lay and the plaque.
function wreck(q, stage) {
  initProps();
  const M = buildWreckModel({ sea: q.sea !== '0' });
  stage.add(M.group);
  if (q.raised !== '1') return { group: M.group, ground: 'sea', warnings: [], dispose() { M.group.traverse((o) => o.geometry?.dispose()); } };
  for (const o of [M.ship, M.outline, M.stern.parent]) o.visible = false;
  const site = buildWreckSite(), rocks = wreckRocks();
  site.group.add(new THREE.Mesh(rocks, propMaterial), new THREE.Mesh(rocks, thinOutline));
  M.group.add(site.group);
  return { group: M.group, ground: 'sea', warnings: [], note: 'where she lay', update(dt, t) { site.update(t); }, dispose() { M.group.traverse((o) => o.geometry?.dispose()); } };
}

/** The nth piece of a kind, moved so it stands at the origin with its foot on the floor. */
function onePiece(pieces, q, build, warnings) {
  const kinds = [...new Set(pieces.map((p) => p.kind))];
  let kind = q.kind;
  if (!kinds.includes(kind)) { warnings.push(`kind=${kind} is not a piece here (${kinds.join(', ')})`); kind = kinds[0]; }
  const all = pieces.filter((p) => p.kind === kind);
  const n = clamp(int(q.n, 0), 0, all.length - 1);
  const p = all[n];
  const made = inkedParts(build(p, pieces.indexOf(p)));
  made.geo.computeBoundingBox();
  made.group.position.set(-p.cx, -made.geo.boundingBox.min.y, -p.cz);
  const holder = new THREE.Group();
  holder.add(made.group);
  holder.userData.note = `${kind} ${n + 1} of ${all.length}`;
  return { holder, geo: made.geo };
}

// The Elder Grove: the whole level, or `kind=fungus&n=2` for one of its pieces.
function grove(q, stage) {
  initProps();
  const warnings = [];
  if (q.kind) {
    const L = buildGroveLayout();
    const { holder, geo } = onePiece(L.pieces, q, (p, i) => pieceArt(p, i, false), warnings);
    stage.add(holder);
    return { group: holder, ground: 'floor', warnings, note: holder.userData.note, dispose() { geo.dispose(); } };
  }
  const level = buildGroveLevel({ name: 'Elder Grove' }, { quality: 'high' });
  stage.add(level.group);
  const pos = { x: 0, y: 0, z: 0 };
  return {
    group: level.group, ground: 'sea', warnings, shoal: shoalOf(level), calm: level.calm,
    update(dt, t, env) { level.update(dt, t, { pos, night: env.night, play: () => {} }); },
    dispose() { level.dispose(); },
  };
}

// Archway Isle: the whole level, or `kind=ledge&n=2` for one of its pieces.
// `at` picks a place for the `spot` view (the story's places, close up), and
// `journal=0` shows the keystone after Journal IV has been taken.
function archway(q, stage) {
  initProps();
  const warnings = [];
  const L = buildArchwayLayout();
  if (q.kind) {
    const { holder, geo } = onePiece(L.pieces, q, (p, i) => archwayPieceArt(p, i), warnings);
    stage.add(holder);
    return { group: holder, ground: 'floor', warnings, note: holder.userData.note, dispose() { geo.dispose(); } };
  }
  const level = buildArchwayLevel({ name: 'Archway Isle' }, { quality: 'high' });
  level.syncStory({ journal: q.journal !== '0' });
  stage.add(level.group);
  const lamp = L.checkpoints.find((c) => c.id === 'keystone');
  const PLACES = {
    // as you come to it along the arch's back, from the shoulder
    keystone: { ...L.spots.journal, span: 4.5, yaw: -Math.PI / 2, pitch: 0.75 },
    lantern: { x: lamp.x, y: lamp.y + 1.3, z: lamp.z, span: 4, yaw: -0.9, pitch: 0.2 },
    cove: { x: L.camp.x, y: L.camp.y + 1.1, z: L.camp.z, span: 5 },
    cave: { x: L.vault.x, y: L.vault.y + 1.5, z: L.vault.z, span: 9 },
    stack: { x: L.chests[0].x, y: L.chests[0].y + 0.8, z: L.chests[0].z, span: 9 },
    arch: { x: 0, y: L.summit.y - 4, z: L.summit.z, span: 48 },
  };
  let at = q.at || 'keystone';
  if (!PLACES[at]) { warnings.push(`at=${at} is not a place here (${Object.keys(PLACES).join(', ')})`); at = 'keystone'; }
  const pos = { x: 0, y: 0, z: 0 };
  return {
    group: level.group, ground: 'sea', warnings, shoal: shoalOf(level), calm: level.calm, spot: PLACES[at], note: q.at ? at : undefined,
    update(dt, t, env) { level.update(dt, t, { pos, night: env.night, play: () => {} }); },
    dispose() { level.dispose(); },
  };
}
const ARCHWAY_PLACES = ['keystone', 'lantern', 'cove', 'cave', 'stack', 'arch'];

// The Sunken Temple: the whole level, or `kind=capital&n=2` for one of its
// pieces. `at` picks a place for the `spot` view, and `journal=0` shows the
// treasury after Journal V has been taken.
function ruins(q, stage) {
  initProps();
  const warnings = [];
  const L = buildTempleLayout();
  if (q.kind) {
    const { holder, geo } = onePiece(L.pieces, q, (p, i) => templePieceArt(p, i), warnings);
    stage.add(holder);
    return { group: holder, ground: 'floor', warnings, note: holder.userData.note, dispose() { geo.dispose(); } };
  }
  const level = buildTempleLevel({ name: 'Sunken Temple Isle' }, { quality: 'high' });
  level.syncStory({ journal: q.journal !== '0' });
  stage.add(level.group);
  const lamp = (id) => L.checkpoints.find((c) => c.id === id);
  const PLACES = {
    beach: { x: L.camp.x - 2, y: L.camp.y + 1.2, z: L.camp.z - 2, span: 9 },
    causeway: { x: L.slabs[2].cx, y: 0.5, z: L.slabs[2].cz, span: 16 },
    colonnade: { x: 0, y: 6, z: -32, span: 34 },
    portico: { x: 0, y: 11, z: 4, span: 24 },
    stair: { x: 0, y: 7, z: -1.5, span: 15, yaw: Math.PI + 0.55, pitch: 0.3 },   // the top of the front stair, from out over the water
    hall: { x: 0, y: 1, z: 23, span: 24, yaw: Math.PI + 0.35, pitch: 1.15 },
    treasury: { x: L.crate.x + 0.6, y: L.crate.y + 1, z: L.crate.z + 0.6, span: 6, yaw: Math.PI, pitch: 0.35 },
    gable: { x: L.chests[0].x, y: L.chests[0].y + 0.8, z: L.chests[0].z, span: 8 },
    shrine: { x: L.vault.x, y: L.vault.y + 1.5, z: L.vault.z, span: 9, yaw: -Math.PI / 2 - 0.3, pitch: 0.3 },   // from the water, into its open front
    breach: { x: 10.5, y: 2.6, z: L.breach.z, span: 13, yaw: Math.PI / 2 + 0.4, pitch: 0.25 },   // from the beach outside
    lantern: { ...lamp('colonnade'), y: lamp('colonnade').y + 1.3, span: 5 },
    // the whole temple: from above the beach, and from the sea as the rowboat comes in
    overview: { x: 4, y: 2, z: -12, span: 105, yaw: 0.9, pitch: 0.8 },
    sea: { x: 4, y: 6, z: -18, span: 72, yaw: Math.PI + 0.55, pitch: 0.3 },
  };
  let at = q.at || 'treasury';
  if (!PLACES[at]) { warnings.push(`at=${at} is not a place here (${Object.keys(PLACES).join(', ')})`); at = 'treasury'; }
  const pos = { x: 0, y: 5, z: -200 };
  return {
    group: level.group, ground: 'sea', warnings, shoal: { x: 0, z: 0, r: L.bounds.r * 0.94, fade: 300 }, calm: L.calm, spot: PLACES[at], note: q.at ? at : undefined,
    update(dt, t, env) { level.update(dt, t, { pos, night: env.night, play: () => {} }); },
    dispose() { level.dispose(); },
  };
}
const TEMPLE_PLACES = ['overview', 'sea', 'beach', 'causeway', 'colonnade', 'stair', 'portico', 'hall', 'treasury', 'gable', 'shrine', 'breach', 'lantern'];

// Mount Cinderhorn: the whole level, or `kind=crag&n=2` for one of its
// pieces. `at` picks a place for the `spot` view, and `journal=0` shows the
// knoll after Journal VI has been taken.
function cinderhorn(q, stage) {
  initProps();
  const warnings = [];
  const L = buildCinderhornLayout();
  if (q.kind) {
    const { holder, geo } = onePiece(L.pieces, q, (p) => cinderPieceArt(p), warnings);
    stage.add(holder);
    return { group: holder, ground: 'floor', warnings, note: holder.userData.note, dispose() { geo.dispose(); } };
  }
  const level = buildCinderhornLevel({ name: 'Mount Cinderhorn' }, { quality: 'high' });
  level.syncStory({ journal: q.journal !== '0' });
  stage.add(level.group);
  const lamp = (id) => L.checkpoints.find((c) => c.id === id);
  const [A, B, Cs] = L.shelves, mid = L.spiral[Math.floor(L.spiral.length / 2)], F = L.fall, fy = (F.y0 + F.y1) / 2;
  // (yaw: where the camera stands, as a heading from the spot; the beach is to the south)
  const PLACES = {
    beach: { x: L.camp.x + 1, y: L.camp.y + 1.1, z: L.camp.z - 0.5, span: 9, yaw: Math.PI + 0.5, pitch: 0.3 },
    forge: { x: L.forge.x + 0.6, y: L.forge.y + 1.2, z: L.forge.z + 0.6, span: 10, yaw: Math.PI + 0.9, pitch: 0.3 },
    flow: { x: 0, y: 4, z: -52, span: 26, yaw: Math.PI + 0.5, pitch: 0.45 },
    wall: { x: (A.cx + Cs.cx) / 2, y: (A.top + Cs.top) / 2, z: (A.cz + Cs.cz) / 2 - 2, span: 30, yaw: Math.PI - 0.45, pitch: 0.2 },
    vent: { x: B.cx, y: B.top + 2.5, z: B.cz, span: 13, yaw: Math.PI - 0.7, pitch: 0.35 },
    shoulder: { x: 0, y: CINDER.notch + 1, z: -25.5, span: 16, yaw: Math.PI + 0.7, pitch: 0.5 },
    crater: { x: 0, y: 14, z: 0, span: 56, yaw: Math.PI, pitch: 0.85 },   // down into it, from over the shoulder
    descent: { x: mid.cx * 0.8, y: mid.top, z: mid.cz * 0.8, span: 26, yaw: Math.atan2(-mid.cx, -mid.cz), pitch: 0.4 },   // looking out at the wall from over the lake
    fall: { x: F.path[5][0] * Math.cos(F.a), y: fy, z: F.path[5][0] * Math.sin(F.a), span: 22, yaw: Math.atan2(-Math.cos(F.a), -Math.sin(F.a)) + 0.3, pitch: 0.3 },
    ridge: { x: 7 * Math.cos(L.aF), y: CINDER.lake + 1, z: 7 * Math.sin(L.aF), span: 22, yaw: L.aF - 0.4, pitch: 0.6 },
    knoll: { x: 1, y: L.knoll.top + 0.8, z: 1.2, span: 9, yaw: Math.PI + 0.5, pitch: 0.5 },
    tally: { x: L.tally.x, y: L.knoll.top + 1, z: L.tally.z - 0.3, span: 3.6, yaw: Math.PI, pitch: 0.1 },
    chimney: { x: 0, y: 16, z: -17.5, span: 22, yaw: 0.25, pitch: 0.25 },   // from over the lake, looking south at the wall under the notch
    rim: { x: L.crags[3].cx, y: L.crags[3].top - 2, z: L.crags[3].cz, span: 34, yaw: Math.PI + 0.9, pitch: 0.3 },   // the stacks on the broken rim, from outside
    horn: { x: L.hornAt.x, y: CINDER.horn.top - 2, z: L.hornAt.z, span: 26, yaw: Math.PI + 1.3, pitch: 0.25 },
    tip: { x: L.chests[0].x, y: L.chests[0].y + 1, z: L.chests[0].z, span: 9, yaw: 1.2, pitch: 0.35 },
    lantern: { ...lamp('half'), y: lamp('half').y + 1.3, span: 6, yaw: Math.atan2(-lamp('half').x, -lamp('half').z), pitch: 0.3 },
    // the whole mountain: from above the beach, and from the sea as the rowboat comes in
    overview: { x: 0, y: 10, z: -8, span: 130, yaw: Math.PI + 0.5, pitch: 0.75 },
    sea: { x: 0, y: 12, z: -20, span: 110, yaw: Math.PI + 0.25, pitch: 0.22 },
  };
  let at = q.at || 'overview';
  if (!PLACES[at]) { warnings.push(`at=${at} is not a place here (${Object.keys(PLACES).join(', ')})`); at = 'overview'; }
  return {
    group: level.group, ground: 'sea', warnings, shoal: shoalOf(level), spot: PLACES[at], note: q.at ? at : undefined,
    update(dt, t, env) { level.update(dt, t, { night: env.night }); },
    dispose() { level.dispose(); },
  };
}
const CINDER_PLACES = ['overview', 'sea', 'beach', 'forge', 'flow', 'wall', 'vent', 'shoulder', 'crater', 'descent', 'fall', 'ridge', 'knoll', 'tally', 'chimney', 'rim', 'horn', 'tip', 'lantern'];

// Frostspire: the whole level, or `kind=pillar&n=2` for one of its pieces.
// `at` picks a place for the `spot` view, and `journal=0` shows the summit
// after Journal VII has been chipped out of the ice.
function frostspire(q, stage) {
  initProps();
  const warnings = [];
  const L = buildFrostspireLayout();
  if (q.kind) {
    const { holder, geo } = onePiece(L.pieces, q, (p) => frostPieceArt(p), warnings);
    stage.add(holder);
    return { group: holder, ground: 'floor', warnings, note: holder.userData.note, dispose() { geo.dispose(); } };
  }
  const level = buildFrostspireLevel({ name: 'Frostspire' }, { quality: 'high' });
  level.syncStory({ journal: q.journal !== '0' });
  stage.add(level.group);
  const lamp = (id) => L.checkpoints.find((c) => c.id === id);
  // (yaw: where the camera stands, as a heading from the spot; `out`: looking in at the wall from outside it)
  const out = (p, span, pitch = 0.3, turn = 0, up = 0.8) => ({ x: p.cx ?? p.x, y: (p.top ?? p.y) + up, z: p.cz ?? p.z, span, yaw: Math.atan2(Math.cos(Math.atan2(p.cz ?? p.z, p.cx ?? p.x) + turn), Math.sin(Math.atan2(p.cz ?? p.z, p.cx ?? p.x) + turn)), pitch });
  const byKind = (kind, k = 0) => L.pieces.filter((p) => p.kind === kind)[k];
  const [R0, R1, R2, R3, RT] = L.rests, T = L.toothAt, G = L.gusts;
  const PLACES = {
    beach: { x: L.camp.x + 2, y: L.camp.y + 1, z: L.camp.z, span: 11, yaw: Math.PI + 0.4, pitch: 0.3 },
    snowshoes: { x: L.snowshoes.x, y: L.snowshoes.y + 0.55, z: L.snowshoes.z, span: 3.4, yaw: Math.PI + 0.9, pitch: 0.22 },
    glacier: { x: 0, y: 3, z: -30, span: 30, yaw: Math.PI + 0.45, pitch: 0.45 },
    pool: { x: L.pool.x, y: L.pool.y + 0.5, z: L.pool.z, span: 13, yaw: Math.PI - 0.5, pitch: 0.6 },
    cave: { x: L.cave.x, y: L.cave.y + 1.2, z: L.cave.z, span: 9, yaw: L.cave.rot + Math.PI, pitch: 0.2 },
    foot: { x: 0, y: 8, z: -9, span: 26, yaw: Math.PI + 0.5, pitch: 0.3 },
    ice: out(byKind('ice', 1), 15, 0.35),
    low: out(R0, 12, 0.3, 0.3),
    gust: out({ x: G[0].x, y: G[0].y, z: G[0].z }, 13, 0.3, 0.2, 1.2),
    balcony: out(L.balcony, 14, 0.35, 0.3),
    camp: out({ x: L.highCamp.x, y: L.highCamp.y, z: L.highCamp.z }, 6, 0.3, -0.5),
    pillars: out(byKind('pillar', 2), 14, 0.25),
    upper: out(byKind('ice', 4), 14, 0.3, 0.2),
    half: out(R2, 13, 0.3, -0.55),
    shoulder: out(L.shoulder, 12, 0.35, 0.3),
    needle: { x: 0, y: 34, z: 0, span: 22, yaw: Math.atan2(Math.cos(R3.a), Math.sin(R3.a)), pitch: 0.2 },
    // the ice slide: the whole fall from out to the side of it, the tongue it leaves from, where it lands by the pool
    slide: { x: 4.5, y: 21, z: -12, span: 44, yaw: Math.PI + 1.25, pitch: 0.12 },
    tongue: { x: L.slide.mouth.x, y: FROST.summit + 0.6, z: L.slide.mouth.z, span: 7, yaw: Math.PI - 0.75, pitch: 0.45 },
    landing: { x: 4.4, y: 5.4, z: -21.6, span: 14, yaw: -2.0, pitch: 0.22 },
    summit: { x: 0, y: FROST.summit + 0.8, z: 0, span: 9, yaw: Math.atan2(Math.cos(L.top.a ?? 0), Math.sin(L.top.a ?? 0)) + 2.2, pitch: 0.45 },
    block: { x: L.block.x, y: L.block.y + 0.4, z: L.block.z, span: 3, yaw: Math.atan2(L.block.x, L.block.z) + 0.6, pitch: 0.35 },
    bridge: { x: L.bridge.cx, y: FROST.balcony, z: L.bridge.cz, span: 26, yaw: Math.atan2(Math.cos(L.bridge.a + 1.3), Math.sin(L.bridge.a + 1.3)), pitch: 0.25 },
    tooth: { x: T.x, y: 21, z: T.z, span: 20, yaw: Math.atan2(RT.cx - T.x, RT.cz - T.z), pitch: 0.2 },
    tip: { x: L.chests[0].x, y: L.chests[0].y + 1, z: L.chests[0].z, span: 9, yaw: Math.atan2(T.x, T.z), pitch: 0.4 },
    lantern: { ...lamp('half'), y: lamp('half').y + 1.3, span: 6, yaw: Math.atan2(lamp('half').x, lamp('half').z), pitch: 0.3 },
    // the whole of it: from above the beach, and from the sea as the rowboat comes in
    overview: { x: 4, y: 17, z: -4, span: 100, yaw: Math.PI + 0.55, pitch: 0.5 },
    sea: { x: 3, y: 18, z: -10, span: 92, yaw: Math.PI + 0.3, pitch: 0.12 },
  };
  let at = q.at || 'overview';
  if (!PLACES[at]) { warnings.push(`at=${at} is not a place here (${Object.keys(PLACES).join(', ')})`); at = 'overview'; }
  const pos = { x: PLACES[at].x, y: PLACES[at].y, z: PLACES[at].z };
  // (someone stands there if the place is on the ground and looked at from close by, as you are by the game's camera: the
  // cloud clears between the eye and them. Not at a place seen from afar, where it would clear a hole round nobody)
  const standing = pos.y - L.groundAt(pos.x, pos.z) < 2.5 && PLACES[at].span <= 20;
  return {
    group: level.group, ground: 'sea', warnings, shoal: shoalOf(level), spot: PLACES[at], note: q.at ? at : undefined,
    update(dt, t, env) { level.update(dt, t, { pos, night: env.night }); },
    dispose() { level.dispose(); },
  };
}
const FROST_PLACES = ['overview', 'sea', 'beach', 'snowshoes', 'glacier', 'pool', 'cave', 'foot', 'ice', 'low', 'gust', 'balcony', 'camp', 'pillars', 'upper', 'half', 'shoulder', 'needle', 'summit', 'block', 'slide', 'tongue', 'landing', 'bridge', 'tooth', 'tip', 'lantern'];

// Tumbledown Key (ashore/tumbledown.js): the level, place by place, with its ladders, boulder, vines and run
// drawn as the game draws them. `fallen=1`: the gate's stone down on the sand, as it lies once a run has begun.
function tumbledown(q, stage) {
  initProps();
  const warnings = [];
  const L = buildTumbledownLayout(), T = TUMBLE_TIERS, M = TUMBLE;
  const level = buildTumbledownLevel({ name: 'Tumbledown Key' }, { quality: 'high' });
  stage.add(level.group);
  const boulders = new Boulders(level, ASHORE), run = new BoulderRun(level, ASHORE);
  const arts = [buildLadders(level.ladders), buildBoulders(boulders), buildVines(level.vines), buildRun(run, [])];
  for (const a of arts) level.group.add(a.group);
  const P = (x, y, z, span, yaw, pitch = 0.3) => ({ x, y, z, span, yaw, pitch });
  const b = L.boulders[0], v = L.vines, G = L.gully, I = L.run.idol, lad = (n) => L.ladders[n];
  const mid = G.path.pts[Math.floor(G.path.pts.length * 0.52)], late = G.path.pts[Math.floor(G.path.pts.length * 0.8)];
  const PLACES = {
    overview: P(M.cx, 8, M.cz, 300, Math.PI - 0.5, 0.75),
    sea: P(M.cx, 8, M.cz, 300, 0.25, 0.12),
    beach: P(L.spawn.x + 6, 2.5, L.spawn.z - 6, 26, 0.5, 0.3),
    gate: P(L.gateStone.x, 3, L.gateStone.z, 16, 0.35, 0.2),
    boulder: P(b.track[b.at][0] + 1, 2.5, b.track[b.at][1] - 2, 15, 0.5, 0.45),
    court: P(22, T.t1 + 2, 84, 26, 0.6, 0.45),
    ladder: P(lad(0).x, (lad(0).y0 + lad(0).y1) / 2, lad(0).z + 1, 13, lad(0).rot + 0.5, 0.25),
    terrace: P(25, T.t2 + 2, 68, 30, 0.25, 0.5),
    gorge: P(v[0].x, T.t3 + 1, (L.gorge.z0 + L.gorge.z1) / 2, 24, Math.PI / 2, 0.15),
    vines: P(v[0].x, T.t3 + 2.5, (L.gorge.z0 + L.gorge.z1) / 2, 16, Math.PI / 2 + 0.7, 0.3),
    fig: P(L.tree.x + 6, T.t3 + 5, L.tree.z, 30, 0.5, 0.2),
    fall: P(L.gorge.x0 + 2, 9, (L.gorge.z0 + L.gorge.z1) / 2, 30, Math.PI / 2, 0.25),
    chest: P(L.chests[0].x - 1, L.chests[0].y + 1, L.chests[0].z + 1, 9, Math.PI / 2 - 0.2, 0.35),
    upper: P(24, T.t5 + 2, 12, 34, 0.8, 0.5),
    shrine: P(I.x + 6, I.y + 1, I.z, 26, Math.PI / 2 + 0.5, 0.5),
    idol: P(I.x, I.y + 1, I.z, 7, Math.PI / 2, 0.25),
    last: P(lad(3).x, lad(3).y0 + 2.5, lad(3).z, 12, Math.PI / 2 + 0.5, 0.25),
    door: P(G.door.x, G.door.y + 4, G.door.z + 6, 18, 0.25, 0.15),
    gully: P(G.door.x, G.door.y + 2, G.door.z - 22, 34, Math.PI, 0.35),
    bend: P(mid.x, mid.y + 2, mid.z, 40, Math.PI + 0.6, 0.6),
    run: P(late.x, late.y + 2, late.z, 30, 0.1, 0.85),
  };
  let at = q.at || 'overview';
  if (!PLACES[at]) { warnings.push(`at=${at} is not a place on Tumbledown Key (${Object.keys(PLACES).join(', ')})`); at = 'overview'; }
  const chase = q.fallen === '1' ? 'run' : null;
  return {
    group: level.group, ground: 'sea', warnings, spot: PLACES[at], note: `Tumbledown Key, ${at}${chase ? ', the gate open' : ''}`,
    update(dt, t) {
      level.update(dt, t, { chase });
      arts[1].update?.(dt, t); arts[2].update?.(dt, t, null, null); arts[3].update?.(dt, t);
    },
    dispose() { for (const a of arts) a.dispose(); level.dispose(); },
  };
}
const TUMBLE_PLACES = ['overview', 'sea', 'beach', 'gate', 'boulder', 'court', 'ladder', 'terrace', 'gorge', 'vines', 'fig', 'fall', 'chest', 'upper', 'shrine', 'last', 'idol', 'door', 'gully', 'bend', 'run'];

// Old Saltmarsh (ashore/saltmarsh.js): the level, place by place, from the strand to the bell, and its chest.
// The sea is to the south (+z); `yaw` is where the camera stands, as a heading from the spot.
function oldsaltmarsh(q, stage) {
  initProps();
  const warnings = [];
  const L = buildSaltmarshLayout(), R = SALT.rows, S = L.questSpots;
  const level = buildSaltmarshLevel({ name: 'Old Saltmarsh' }, { quality: 'high' });
  stage.add(level.group);
  // the chest, as ashore.js stands it (the level doesn't draw its pickups)
  const chest = propMesh('chest'), C0 = L.chests[0];
  chest.position.set(C0.x, C0.y, C0.z); chest.rotation.y = C0.yaw || 0; chest.scale.setScalar(0.55);
  level.group.add(chest);
  const P = (x, y, z, span, yaw, pitch = 0.3) => ({ x, y, z, span, yaw, pitch });
  const PLACES = {
    overview: P(0, 12, 14, 150, 0.45, 0.7),
    sea: P(0, 10, 20, 150, 0.2, 0.18),
    back: P(0, 16, 0, 170, Math.PI - 0.6, 0.5),
    strand: P(-5, 2, 60, 24, 0.9, 0.3),
    dock: P(0, 3, 56, 18, -0.6, 0.35),
    quay: P(8, R.quay.top + 1.5, 42, 28, 0.3, 0.45),
    roofs: P(13, 5.5, 36, 20, 0.35, 0.45),
    chest: P(-25.6, 8.5, 25, 13, -0.35, 1.05),
    fifth: P(26.9, 7.5, 35, 10, -0.6, 0.45),
    street: P(S.seeds.x, R.first.top + 1.5, 27, 22, 0.3, 0.45),
    stair: P(-8, R.first.top + 2.5, 23.5, 12, 0.5, 0.4),
    square: P(4, R.square.top + 1.5, 13, 36, 0.35, 0.55),
    stones: P(-18, R.square.top + 0.5, 19, 12, 0.3, 0.5),
    office: P(S.charts.x + 0.9, R.square.top + 1.5, 10, 13, 0.25, 0.6),
    breach: P(L.breach.x0 + 0.8, R.square.top + 0.6, 21.6, 8, 2.75, 0.45),
    climb: P(-18.5, 15, 10.5, 18, 1.1, 0.45),
    falls: P(-18, 10, 26, 36, 0.15, 0.3),
    shore: P(-18, 1, 60, 20, 0.7, 0.4),
    yard: P(2, R.yard.top + 1.5, -5, 30, 0.4, 0.55),
    tools: P(S.tools.x, R.yard.top + 1, -8, 9, 0.5, 0.4),
    vent: P(L.vent.cx + 0.8, R.yard.top + 2.5, L.vent.cz, 14, -0.5, 0.3),
    bell: P(L.bell.x - 0.8, L.bell.y + 0.8, L.bell.z - 0.4, 9, -0.6, 0.5),
    top: P(SALT.peak.x, 42, SALT.peak.z + 6, 64, 0.3, 0.4),
  };
  let at = q.at || 'overview';
  if (!PLACES[at]) { warnings.push(`at=${at} is not a place on Old Saltmarsh (${Object.keys(PLACES).join(', ')})`); at = 'overview'; }
  return {
    group: level.group, ground: 'sea', warnings, shoal: shoalOf(level), spot: PLACES[at], note: `Old Saltmarsh, ${at}`,
    update(dt, t, env) { level.update(dt, t, { night: env.night }); },
    dispose() { level.dispose(); },
  };
}
const SALT_PLACES = ['overview', 'sea', 'back', 'strand', 'dock', 'quay', 'roofs', 'fifth', 'street', 'stair', 'square', 'stones', 'office', 'breach', 'chest', 'climb', 'falls', 'shore', 'yard', 'tools', 'vent', 'bell', 'top'];

// The ridge walk (ashore/ridge.js): the level, place by place. `at=data` (or `data=1` with a place) shows the
// baked data it stands on instead: the real ground and the real path, before anything is built (ridge-view.js).
function ridge(q, stage) {
  const warnings = [];
  if (q.at === 'data' || q.data === '1') {
    const view = buildRidgeData({ deck: q.deck !== '0' });
    stage.add(view.group);
    let at = q.at || 'data';
    if (!view.spots[at]) { warnings.push(`at=${at} is not a place in the data (${RIDGE_PLACES.join(', ')})`); at = 'data'; }
    return {
      group: view.group, ground: 'none', warnings, spot: view.spots[at], look: { y: 30 },
      note: `${at === 'data' ? 'the baked data' : `${at} (the data)`} · ${RIDGE.length} m of path for ${(RIDGE.realLength / 1000).toFixed(1)} km · 1:${RIDGE.across}`,
      dispose() { view.dispose(); },
    };
  }
  initProps();
  const L = buildRidgeLayout();
  const level = buildRidgeLevel({ name: 'Spindle Highlands' }, { quality: q.low === '1' ? 'low' : 'high' });
  stage.add(level.group);
  /** From `back` metres behind a point of the path, looking the way the walk goes. */
  const ahead = (s, span, pitch = 0.3, back = 10, turn = 0, up = 1) => { const p = L.main.at(s), a = L.main.at(s - back); return { x: p.x, y: p.y + up, z: p.z, span, yaw: Math.atan2(a.x - p.x, a.z - p.z) + turn, pitch }; };
  const S = L.stairway, T = L.tunnels, F = L.face, K = L.corners;
  const PLACES = {
    overview: { x: 0, y: 26, z: 20, span: 300, yaw: Math.PI / 2 + 0.5, pitch: 0.55 },
    beach: { x: L.spawn.x, y: 2, z: L.spawn.z, span: 26, yaw: 0.5, pitch: 0.12 },
    zigzag: { x: F.xa, y: 22, z: (F.zc + F.zb) / 2, span: 62, yaw: 0.25, pitch: 0.2 },
    corner: { x: K[2].x, y: K[2].y + 1, z: K[2].z, span: 16, yaw: 0.9, pitch: 0.35 },
    areeiro: { x: L.plaza.x, y: L.plaza.y + 1.2, z: L.plaza.z, span: 24, yaw: 0.5, pitch: 0.35 },
    dome: { x: L.station.x, y: L.plaza.y + 3, z: L.station.z + 1, span: 15, yaw: 2.4, pitch: 0.16 },
    // the radar station from the head of the Stairway to Heaven, looking back the way you came
    lookback: { x: L.station.x, y: L.plaza.y - 2, z: L.station.z, span: 70, yaw: Math.atan2(L.main.at(S.from).x - L.station.x, L.main.at(S.from).z - L.station.z), pitch: 0.06, fov: 20 },
    // in the cloud at the saddle: where the path is deepest under it
    incloud: ahead((L.under[L.under.length - 1][0] + L.under[L.under.length - 1][1]) / 2, 20, 0.3, 9),
    sign: { x: L.sign.x, y: L.sign.y + 1.3, z: L.sign.z, span: 8, yaw: L.sign.rot, pitch: 0.12 },
    ridge: ahead(6, 60, 0.3, -16, 0, 2),
    nest: { x: L.nest.cx, y: L.nest.top + 1, z: L.nest.cz, span: 20, yaw: Math.atan2(L.nest.cx - L.nestWay[0].x, L.nest.cz - L.nestWay[0].z) + Math.PI + 0.7, pitch: 0.35 },
    crest: ahead((L.crest.from + L.crest.to) / 2, 30, 0.3, 10),
    // the photo: from the head of the Stairway to Heaven, looking down it; and back up it from its foot
    stairway: ahead((S.from + S.to) / 2, 38, 0.42, (S.to - S.from) / 2 + 2),
    foot: ahead((S.from + S.to) / 2, 34, 0.12, -(S.to - S.from) / 2 - 4),
    rija: ahead(L.washout.from + 1.5, 16, 0.4, 8),
    hairpin: ahead(L.bends[2], 22, 0.5, 8),
    tunnel: ahead(T[0][0] - 1, 18, 0.2, 9),
    // close on the stones dressed round a tunnel's mouth
    mouth: ahead(T[0][0], 6, 0.05, 4.5, 0, 1.3),
    boulder: ahead(L.boulder.s + 1.5, 11, 0.45, 4.5),
    torres: ahead(L.scramble[0].s, 20, 0.45, 9, 0.6),
    saddle: ahead(RIDGE.places.saddle.at - 8, 40, 0.3, 12, 0, 6),
    abrigo: ahead(L.hut.s, 18, 0.3, 9),
    ruivo: { x: L.top.x, y: L.top.y + 1.2, z: L.top.z, span: 18, yaw: Math.PI - 0.6, pitch: 0.35 },
    back: { x: L.top.x, y: L.top.y + 2, z: L.top.z + 30, span: 130, yaw: Math.PI + 0.25, pitch: 0.3 },
  };
  let at = q.at || 'overview';
  if (!PLACES[at]) { warnings.push(`at=${at} is not a place here (${Object.keys(PLACES).join(', ')}, or data)`); at = 'overview'; }
  const pos = { x: PLACES[at].x, y: PLACES[at].y, z: PLACES[at].z };
  // (someone stands there if the place is on the ground and looked at from close by, as you are by the game's camera: the
  // cloud clears between the eye and them. Not at a place seen from afar, where it would clear a hole round nobody)
  const standing = pos.y - L.groundAt(pos.x, pos.z) < 2.5 && PLACES[at].span <= 20;
  return {
    group: level.group, ground: 'sea', warnings, shoal: shoalOf(level), spot: PLACES[at], look: { y: 30 }, note: q.at ? at : undefined,
    // (`eye`: the cloud closes round whoever stands at the place, as it would round you there)
    update(dt, t, env) { level.update(dt, t, { pos: standing ? pos : null, eye: { x: pos.x, y: pos.y + 0.6, z: pos.z }, night: env?.night || 0 }); },
    dispose() { level.dispose(); },
  };
}
const RIDGE_LEVEL_PLACES = ['overview', 'beach', 'zigzag', 'corner', 'areeiro', 'dome', 'lookback', 'incloud', 'sign', 'ridge', 'nest', 'crest', 'stairway', 'foot', 'rija', 'hairpin', 'tunnel', 'mouth', 'boulder', 'torres', 'saddle', 'abrigo', 'ruivo', 'back'];

// The great arch as seen from the sea (sea-arch.js). The `spot` view is the
// storm lantern on its keystone.
function arch(q, stage) {
  initProps();
  const A = buildSeaArch({ world: (x, z) => [x, z], glowMap: glowTexture() });
  stage.add(A.group);
  return {
    group: A.group, ground: 'sea', warnings: [], spot: { x: 0.8, y: ARCH.crown + 5, z: -3.4, span: 9 },
    update(dt, t, env) { A.update(t, env.night); },
    dispose() {}, // its geometry is shared with the game's own arch
  };
}

// The Sunken Temple as seen from the sea (sea-temple.js), on a sand mound that
// stands in for the island. `at` picks a close look for the `spot` view.
const TEMPLE_SEA_PLACES = ['portico', 'colonnade', 'steps', 'face', 'hall'];
function temple(q, stage) {
  initProps();
  const warnings = [], deck = 14;
  const M = buildSeaTemple({ deck, glowMap: glowTexture() });
  const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 12), new THREE.MeshLambertMaterial({ color: '#e8d6a6' }));
  mound.scale.set(150, deck + 4, 130);
  mound.position.set(0, -6, 95);
  M.group.add(mound);
  stage.add(M.group);
  const H = TEMPLE_SEA.hall;
  const PLACES = {
    portico: { x: 0, y: deck + 22, z: TEMPLE_SEA.porticoZ, span: 70, yaw: Math.PI + 0.4, pitch: 0.25 },
    colonnade: { x: 0, y: 10, z: -75, span: 120, yaw: Math.PI + 0.3, pitch: 0.2 },
    steps: { x: 0, y: deck / 2, z: -14, span: 64, yaw: Math.PI + 1.0, pitch: 0.22 },
    face: { x: -33, y: 0, z: -58, span: 22, yaw: Math.PI - 0.6, pitch: 0.5 },
    hall: { x: 0, y: deck, z: (H.z0 + H.z1) / 2, span: 80, yaw: Math.PI + 0.2, pitch: 0.9 },
  };
  let at = q.at || 'portico';
  if (!PLACES[at]) { warnings.push(`at=${at} is not a place here (${Object.keys(PLACES).join(', ')})`); at = 'portico'; }
  return {
    group: M.group, ground: 'sea', warnings, spot: PLACES[at], note: q.at ? at : undefined,
    update(dt, t, env) { M.update(t, env.night, null); },
    dispose() { M.group.traverse((o) => o.geometry?.dispose()); mound.material.dispose(); },
  };
}

// Mount Cinderhorn as seen from the sea (sea-volcano.js), on a plain cone that
// stands in for the island. `at` picks a close look for the `spot` view.
const VOLCANO_SEA_PLACES = ['mountain', 'crown', 'horn', 'river', 'shore'];
function volcano(q, stage) {
  initProps();
  const warnings = [], R = 300, PEAK = 240, lake = 176;
  // the island's own shape (world.js, islandHeight), without its lumps
  const ground = (x, z) => { const s = 1 - Math.hypot(x, z) / R; return s <= 0 ? Math.max(-40, s * 43) : PEAK * Math.pow(s, 1.9) + 1.3 * Math.min(1, s * 10) - (s > 0.8 ? Math.min(1, (s - 0.8) / 0.12) * PEAK * 0.3 : 0); };
  const M = buildSeaVolcano({ ground, lake, glowMap: glowTexture() });
  const cone = new THREE.PlaneGeometry(R * 2.2, R * 2.2, 120, 120).rotateX(-Math.PI / 2);
  { const p = cone.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.max(-8, ground(p.getX(i), p.getZ(i)))); }
  cone.computeVertexNormals();
  const coneMat = new THREE.MeshLambertMaterial({ color: '#4a3d3a' });
  M.group.add(new THREE.Mesh(cone, coneMat));
  stage.add(M.group);
  const hx = Math.cos(VOLCANO_SEA.hornA) * VOLCANO_SEA.rimR, hz = Math.sin(VOLCANO_SEA.hornA) * VOLCANO_SEA.rimR, mid = M.river[Math.floor(M.river.length / 2)];
  const PLACES = {
    mountain: { x: 0, y: 150, z: 0, span: 640, yaw: Math.PI + 0.5, pitch: 0.12 },   // as you come from Port Haven
    crown: { x: 0, y: lake + 14, z: 0, span: 190, yaw: Math.PI + 0.35, pitch: 0.55 },
    horn: { x: hx, y: lake + 52, z: hz, span: 130, yaw: -1.5, pitch: 0.15 },   // from outside the rim, clear of the smoke
    river: { x: mid.x, y: mid.y, z: mid.z, span: 170, yaw: Math.PI + 0.7, pitch: 0.4 },
    shore: { x: M.mouth.x, y: 14, z: M.mouth.z, span: 110, yaw: Math.PI + 0.6, pitch: 0.25 },
  };
  let at = q.at || 'mountain';
  if (!PLACES[at]) { warnings.push(`at=${at} is not a place here (${Object.keys(PLACES).join(', ')})`); at = 'mountain'; }
  return {
    group: M.group, ground: 'sea', warnings, spot: PLACES[at], note: q.at ? at : undefined,
    update(dt, t, env) { M.update(t, env.night); },
    dispose() { M.dispose(); cone.dispose(); coneMat.dispose(); },
  };
}

// Saltmarsh Harbor and Saffron Reach (Phase 13): the two real islands, built by the
// game's own world and streamer, so the mountain, its wisp of cloud, the town, the dock
// and the fishing jetty are what the game draws. `at` picks what to look at; `trip` 0 is
// the mountain at rest, 1-3 the run (sea-eruption.js stood on the summit as eruption.js
// does: smoke and sparks, then the lava and the town's edge alight, then the summit
// gone); `after=1` is the world afterwards (world.applyEruption): Old Saltmarsh burning,
// and New Saltmarsh's camp round the jetty. The ash sky is `weather=haze | ashfall`.
// `grown=0-3` (with after=1) is how far the new town has got (camp-layout.js): the camp,
// gardens and frames, houses and the tower, the bell. `newtown` is all of it as you sail
// in, `tower`, `houses`, `gardens` and `crane` close looks.
const ERUPTION_PLACES = ['mountain', 'summit', 'town', 'dock', 'reach', 'jetty', 'camp', 'newtown', 'tower', 'houses', 'gardens', 'crane', 'channel'];
const NEW_TOWN_PLACES = ['jetty', 'camp', 'newtown', 'tower', 'houses', 'gardens', 'crane'];
let galleryWorld = null;
function eruption(q, stage) {
  initProps();
  const warnings = [];
  const trip = ['0', '1', '2', '3'].includes(q.trip ?? '0') ? Number(q.trip ?? 0) : (warnings.push(`trip=${q.trip} is not 0-3`), 0);
  const after = q.after === '1';
  if (after && trip) warnings.push('after=1 is the world afterwards: trip is ignored');
  const grown = ['0', '1', '2', '3'].includes(q.grown ?? '0') ? Number(q.grown ?? 0) : (warnings.push(`grown=${q.grown} is not 0-3`), 0);
  if (grown && !after) warnings.push('grown is how far New Saltmarsh has got: it needs after=1');
  galleryWorld ||= new World(WORLD_SEED);
  const W = galleryWorld, A = W.islands[ERUPTION.from], B = W.islands[ERUPTION.to];
  W.applyEruption(after, NAMES);
  W.growTown(after ? grown : 0);
  A.mountain = !after && !trip;
  let at = q.at || 'mountain';
  if (!ERUPTION_PLACES.includes(at)) { warnings.push(`at=${at} is not a place here (${ERUPTION_PLACES.join(', ')})`); at = 'mountain'; }
  // the island being looked at stands in the middle; the channel view has the water between them there
  const mid = { x: (A.dock.x + B.dock.x) / 2, z: (A.dock.z + B.dock.z) / 2 };
  const c = at === 'channel' ? mid : at === 'reach' || NEW_TOWN_PLACES.includes(at) ? B : A;
  const root = new THREE.Group(), holder = new THREE.Group();
  holder.position.set(-c.x, 0, -c.z);
  root.add(holder);
  stage.add(root);
  const S = new IslandStreamer(holder, W, 'high');
  for (const I of at === 'channel' ? [A, B] : [c]) S.build(I);
  // the mountain on fire, during the run (afterwards the streamer builds Old Saltmarsh's own)
  const M = trip && !after && c === A || trip && !after && at === 'channel' ? buildSaltmarshFire({ I: A, ground: drawnHeight(A), glowMap: glowTexture(), level: trip }) : null;
  if (M) { M.group.position.set(A.x, 0, A.z); holder.add(M.group); }
  const P = (x, z, y = 0) => ({ x: x - c.x, y, z: z - c.z });
  const from = (p, q2) => Math.atan2(q2.x - p.x, q2.z - p.z); // the yaw that looks at p from q2's side
  let top = { h: -Infinity };
  for (let x = -40; x <= 40; x += 4) for (let z = -40; z <= 40; z += 4) { const h = islandHeight(A, A.x + x, A.z + z); if (h > top.h) top = { x: A.x + x, z: A.z + z, h }; }
  const dockRoot = (I) => ({ x: I.x + Math.cos(I.dock.angle) * I.dock.coastR, z: I.z + Math.sin(I.dock.angle) * I.dock.coastR });
  const PLACES = {
    mountain: { ...P(A.x, A.z, 40), span: 470, yaw: from(A, B.dock), pitch: 0.1 },          // as the jetty sees it
    summit: { ...P(top.x, top.z, top.h + 8), span: 90, yaw: from(A, A.dock) + 0.5, pitch: 0.18 },
    town: { ...P(dockRoot(A).x, dockRoot(A).z, 14), span: 190, yaw: from(A, A.dock) - 0.25, pitch: 0.22 },
    dock: { ...P(A.dock.x, A.dock.z, 3), span: 60, yaw: from(A, A.dock) + 0.9, pitch: 0.3 },
    reach: { ...P(B.x, B.z, 40), span: 380, yaw: from(B, A.dock), pitch: 0.1 },             // as Saltmarsh's dock sees it
    jetty: { ...P(B.dock.x, B.dock.z, 3), span: 64, yaw: from(B, B.dock) + 0.9, pitch: 0.32 },
    camp: { ...P(B.x + Math.cos(B.dock.angle) * (B.dock.coastR - 25), B.z + Math.sin(B.dock.angle) * (B.dock.coastR - 25), 4), span: 64, yaw: from(B, B.dock) - 0.3, pitch: 0.3 },
    channel: { ...P(mid.x, mid.z, 20), span: 640, yaw: from(A, B) + Math.PI / 2, pitch: 0.2 },
  };
  // New Saltmarsh, by its own measures (camp-layout.js): s along the shore from the pier, d inland
  const F = campFrame(B), town = (s, d, y, span, turn, pitch) => { const p = F.at(s, d); return { ...P(B.x + p.x, B.z + p.z, y), span, yaw: from(B, B.dock) + turn, pitch }; };
  Object.assign(PLACES, {
    newtown: town(44, 22, 9, 118, 0.12, 0.2),    // all of it, as you sail in
    tower: town(0, 24, 17, 44, -0.35, 0.16),
    houses: town(38, 28, 9, 62, 0.3, 0.26),
    gardens: town(82, 34, 10, 52, 0.45, 0.3),
    crane: town(-4, 6, 4, 26, -0.7, 0.22),
  });
  if (trip >= 3 && !after && at === 'mountain') PLACES.mountain = { ...PLACES.mountain, y: 140, span: 820 };   // the column of ash
  return {
    group: root, ground: 'sea', warnings, spot: PLACES[at], note: q.at ? at : undefined,
    update(dt, t, env) { S.animate(t, env.night, null); M?.update(t, env.night); },
    dispose() { for (const [K, rec] of [...S.built]) S.destroy(K, rec); M?.dispose(); W.applyEruption(false); W.growTown(0); A.mountain = true; },
  };
}

// One real island at sea, as the game's own world and streamer build it (Phase 11:
// islands with shapes). `name` picks the island, or `form` the biggest island of a form
// (`pick=1`: the next biggest); `at` picks the look: `chart` is
// straight down, `deck` from a boat 400 m off on Port Haven's side, `crow` from her
// crow's nest, `back` from the far side; an island with water of its own also has `bowl`
// (its far shore, from the way in) and `mouth` (the way in); a crescent has `horn` (the
// end of one) and Moon Island `flowers` (the bowl's shore, close). Spindle Highlands has
// `dome` (its peak, close), and `reported=1` shows the dome the ridge walk's report puts
// there (sea-ridge.js). Tumbledown Key has `ruin` and `gate`, and `tumbled=1` shows the great stone down
// in the gate, as it is once the idol has been carried out (sea-tumbledown.js).
const ISLAND_PLACES = ['chart', 'deck', 'crow', 'back', 'bowl', 'mouth', 'horn', 'flowers', 'dome', 'ruin', 'gate', 'surf', 'surf-above', 'shallows', 'shallows-above', 'shelf', 'shelf-above'];
const ISLAND_NAMES = [...Object.keys(SHAPED), 'Archway Isle', 'Port Haven', 'Saffron Reach', 'Tumbledown Key'];
function island(q, stage) {
  initProps();
  const warnings = [];
  galleryWorld ||= new World(WORLD_SEED);
  const W = galleryWorld, name = q.name || 'Moon Island';
  let I = W.islands.find((K) => K.name.toLowerCase() === name.toLowerCase());
  // form=twin: the biggest island of that form (form=round: the biggest plain one that isn't a port or a landmark)
  if (q.form) {
    const of = W.islands.filter((K) => !K.port && !K.landmark && (K.form?.kind || 'round') === q.form).sort((a, b) => b.r - a.r);
    if (of.length) I = of[Math.min(of.length - 1, Number(q.pick) || 0)];
    else warnings.push(`form=${q.form} is not a form any island has (${['round', ...Object.keys(FORMS)].join(', ')})`);
  }
  // piece=windmill: the island the world gives that set piece (pick=1 the next one)
  if (q.piece) {
    const of = W.islands.filter((K) => K.piece === q.piece);
    if (of.length) I = of[Math.min(of.length - 1, Number(q.pick) || 0)];
    else warnings.push(`piece=${q.piece} is not a set piece any island has (${SET_KINDS.join(', ')})`);
  }
  if (!I) { warnings.push(`name=${name} is not an island (try ${W.islands.filter((K) => K.form).map((K) => K.name).join(', ')})`); I = W.islands.find((K) => K.name === 'Moon Island'); }
  const root = new THREE.Group(), holder = new THREE.Group();
  holder.position.set(-I.x, 0, -I.z);
  root.add(holder);
  stage.add(root);
  const S = new IslandStreamer(holder, W, 'high');
  S.build(I);
  const P = (x, z, y = 0) => ({ x: x - I.x, y, z: z - I.z });
  const from = (p, q2) => Math.atan2(q2.x - p.x, q2.z - p.z); // the yaw that looks at p from q2's side
  const home = W.islands[0], far = { x: I.x * 2 - home.x, z: I.z * 2 - home.z };
  const PLACES = {
    chart: { ...P(I.x, I.z), span: Math.min(I.bound * 2.1, 700), yaw: 0, pitch: 1.5, fov: 86 },   // north up as on the game's chart, from just under the clouds
    deck: { ...P(I.x, I.z, I.peak * 0.4), span: I.r * 2.6, yaw: from(I, home), pitch: 0.03 },
    crow: { ...P(I.x, I.z, I.peak * 0.3), span: I.r * 2.6, yaw: from(I, home), pitch: 0.14 },
    back: { ...P(I.x, I.z, I.peak * 0.4), span: I.r * 2.6, yaw: from(I, far), pitch: 0.06 },
  };
  const Sp = I.form?.spots;
  if (Sp) {
    // its own water: from the way in looking at the far shore, and from that shore looking out
    PLACES.bowl = { ...P(Sp.shore.x, Sp.shore.z, 6), span: Math.max(120, Math.hypot(Sp.mouth.x - Sp.shore.x, Sp.mouth.z - Sp.shore.z) * 1.2), yaw: from(Sp.shore, Sp.mouth), pitch: 0.16 };
    PLACES.mouth = { ...P(Sp.mouth.x, Sp.mouth.z, 4), span: 190, yaw: from(Sp.mouth, Sp.shore) + 0.5, pitch: 0.3 };
  }
  if (Sp?.horns) {
    const H = Sp.horns[0];
    PLACES.bowl = { ...P(Sp.shore.x, Sp.shore.z, I.peak * 0.3), span: I.r * 1.5, yaw: from(Sp.shore, Sp.mouth), pitch: 0.1 };
    PLACES.horn = { ...P(H.x, H.z, 2), span: 110, yaw: from(H, Sp.bowl) + 0.5, pitch: 0.3 };
    PLACES.flowers = { ...P(Sp.shore.x, Sp.shore.z, 2), span: 46, yaw: from(Sp.shore, Sp.mouth) + 0.4, pitch: 0.3 };
  }
  // the ridge walk's dome on its peak, close, as you'd see it from the side facing home
  if (I.secret) PLACES.dome = { ...P(I.landmarkAt.x, I.landmarkAt.z, I.landmarkAt.y + 4), span: 60, yaw: from(I, home) + 0.4, pitch: 0.16 };
  // its set piece where it stands (world.js, buildSetPieceSea), from its front: the side facing home, or for one on the shore the water
  if (I.pieceAt) { const A = I.pieceAt, T = SET_PIECES[I.piece].tall * SEA_SCALE; PLACES.piece = { ...P(I.x + A.x, I.z + A.z, A.y + T * 0.45), span: T * 2.6 + 12, yaw: A.rot + 0.35, pitch: 0.12 }; }
  // Tumbledown Key's ruin on its hill and its gate on the beach, each from the sea's side
  if (I.mark === 'tumbledown') {
    const G = I.gateAt, side = { x: G.x + Math.sin(G.rot) * 100, z: G.z + Math.cos(G.rot) * 100 };
    PLACES.ruin = { ...P(I.landmarkAt.x, I.landmarkAt.z, I.landmarkAt.y + 8), span: 70, yaw: from(I, side) + 0.35, pitch: 0.16 };
    PLACES.gate = { ...P(G.x, G.z, G.y + 4), span: 40, yaw: from(G, side) + 0.4, pitch: 0.14 };
  }
  // the sea's foam, where the home side's coast is: the surf, the shallows 150 m off and the shelf's edge, each from low and from above
  const hd = Math.hypot(home.x - I.x, home.z - I.z) || 1, ux = (home.x - I.x) / hd, uz = (home.z - I.z) / hd;
  let cr = I.r * 0.5;
  while (cr < I.bound * 1.6 && islandHeight(I, I.x + ux * cr, I.z + uz * cr) > 0) cr += 2;
  const off = (d, y = 1) => P(I.x + ux * (cr + d), I.z + uz * (cr + d), y);
  const lens = { fov: 55 }; // the game's own
  Object.assign(PLACES, {
    surf: { ...off(4), span: 60, yaw: from(I, home) + 0.9, pitch: 0.2, ...lens }, 'surf-above': { ...off(8), span: 90, yaw: from(I, home) + 0.5, pitch: 0.95, ...lens },
    shallows: { ...off(150), span: 200, yaw: from(I, home) + 0.25, pitch: 0.1, ...lens }, 'shallows-above': { ...off(170), span: 300, yaw: from(I, home) + 0.4, pitch: 0.8, ...lens },
    shelf: { ...off(780), span: 300, yaw: from(I, home) + 0.25, pitch: 0.1, ...lens }, 'shelf-above': { ...off(780), span: 380, yaw: from(I, home) + 0.4, pitch: 0.7, ...lens },
  });
  const env = { ridge: q.reported === '1', tumbled: q.tumbled === '1' };
  if (q.reported != null && !I.secret) warnings.push(`reported=${q.reported}: ${I.name} has no secret to report`);
  let at = q.at || 'crow';
  if (!PLACES[at]) { warnings.push(`at=${at} is not a place on ${I.name} (${Object.keys(PLACES).join(', ')})`); at = 'crow'; }
  return {
    group: root, ground: 'sea', warnings, spot: PLACES[at], note: `${I.name}${q.at ? ', ' + at : ''}${env.ridge ? ', reported' : ''}`,
    shore: { world: W, x: I.x, z: I.z },
    update(dt, t, e) { S.animate(t, e.night, null, env); },
    dispose() { for (const [F, rec] of [...S.built]) S.destroy(F, rec); },
  };
}

// A port's town (Phase 14: sea-town.js), on its real island as the game's own world
// and streamer build it. `port` picks the port; `at` a close look for the `spot` view
// (none = the whole town); the views `deck` (from a deck 400 m out on the way in),
// `crow` (from her crow's nest, nearer) and `chart` (straight down) are the town's own.
// `low=1` is the Low quality town, `lod=mid|far` what is drawn of it from further off,
// and `ship=<tier>` lies a ship of that tier at the pier, for scale.
const TOWN_PLACES = ['quay', 'street', 'square', 'feature', 'light', 'cottage', 'slipway', 'ship', 'stern', 'beach', 'pans', 'stilts', 'stair', 'mills', 'mouth', 'piers', 'house', 'garden', 'hill', ...EAST_PLACES];
function town(q, stage) {
  initProps();
  const warnings = [];
  galleryWorld ||= new World(WORLD_SEED);
  const name = q.port || 'Port Haven', found = findPort(name, galleryWorld), W = found?.W || galleryWorld;
  let I = found?.I;
  if (!I) { warnings.push(`port=${name} is not a port (${portNames(galleryWorld).join(', ')})`); I = W.home; }
  // the house on the far harbour's hill: `house=0-3` of its shares paid (town-east-hill.js)
  if (q.house != null && !PORTS[I.name]?.hill) warnings.push(`${I.name} has no house on its hill: house=${q.house} shows nothing`);
  if (PORTS[I.name]?.hill) I.house = clamp(int(q.house, 0), 0, 3);
  if (!townSpec(I.name)) warnings.push(`${I.name} has no town yet: it keeps its huts (built: ${Object.keys(PORTS).filter((k) => PORTS[k].ready).join(', ')})`);
  const root = new THREE.Group(), holder = new THREE.Group();
  holder.position.set(-I.x, 0, -I.z);
  root.add(holder);
  stage.add(root);
  const S = new IslandStreamer(holder, W, q.low === '1' ? 'low' : 'high');
  S.build(I);
  const T = layoutTown(I), rec = S.built.get(I);
  let lod = q.lod || 'near';
  if (!['near', 'mid', 'far'].includes(lod)) { warnings.push(`lod=${lod} is not a level of detail (near, mid, far)`); lod = 'near'; }
  for (const o of rec.lod.outline) o.visible = lod !== 'far';
  for (const o of rec.lod.detail) o.visible = lod === 'near';
  for (const o of rec.lod.far) o.visible = lod === 'far';
  // a ship at the pier, for scale
  let boat = null, values = null;
  if (q.ship != null) {
    boat = new Boat(root, {});
    const tier = clamp(int(q.ship, 0), 0, MAX_TIER), levels = Object.fromEntries(UPGRADES.map((U) => [U.key, tier]));
    values = Object.fromEntries(UPGRADES.map((U) => [U.key, upgradeValue(levels, U.key)]));
    boat.applyUpgrades(levels, values);
    boat.place(I.dock.x - I.x, I.dock.z - I.z, I.dock.heading);
    boat.sailLevel = 0; boat.sailVis = 0.06; boat.lookYaw = 0;
  }
  const D = I.dock, dir = [Math.cos(D.angle), Math.sin(D.angle)], ahead = Math.atan2(dir[0], dir[1]);
  const foot = { x: dir[0] * D.coastR, z: dir[1] * D.coastR }, H = (x, z) => islandHeight(I, I.x + x, I.z + z);
  // from the sea: 400 m and 250 m out from the foot of the pier, through a long lens, so the town is as big in a
  // sheet's cell as the game's own lens draws it across a 1280 px screen
  const lens = (dist, fov) => 2 * dist * Math.tan((fov * Math.PI) / 360);
  const frames = {
    deck: { ...foot, y: 15, span: lens(400, 20), yaw: ahead, pitch: -0.027, fov: 20 },
    crow: { ...foot, y: 15, span: lens(250, 26), yaw: ahead, pitch: 0.075, fov: 26 },
    chart: { x: 0, y: 0, z: 0, span: Math.min(I.bound * 2.1, 700), yaw: 0, pitch: 1.5, fov: 86 },
  };
  const PLACES = { town: { x: foot.x * 0.6, y: 12, z: foot.z * 0.6, span: 230, yaw: ahead + 0.45, pitch: 0.3 } };
  // grandfather's ship on Port Haven's slipway: `restore=0-6` the stages paid for (sea-slipway.js)
  const restore = q.restore == null ? 0 : clamp(int(q.restore, 0), 0, 6);
  const slip = S.anims.find((A) => A.slipway)?.slipway;
  if (q.restore != null && !slip) warnings.push(`${I.name} has no slipway: restore=${q.restore} shows nothing`);
  if (T) {
    const at = (s, d, y = 0) => { const P = T.at(s, d); return { x: P.x, y: H(P.x, P.z) + y, z: P.z }; };
    const of = (L, y) => ({ x: L.x, y: L.floor + y, z: L.z });
    Object.assign(PLACES, {
      town: { x: T.centre.x, y: T.centre.y, z: T.centre.z, span: T.centre.r * 2.5, yaw: ahead + 0.45, pitch: 0.3 },
      quay: { ...at(14, 6, 3), span: 74, yaw: ahead + 0.55, pitch: 0.16 },
      street: { ...at(0, 30, 5), span: 62, yaw: ahead + 0.06, pitch: 0.2 },
      square: { x: T.square.x, y: H(T.square.x, T.square.z) + 5, z: T.square.z, span: 58, yaw: ahead - 0.5, pitch: 0.5 },
      ...(T.feature ? { feature: { ...of(T.feature, T.feature.h * 0.55), span: Math.max(T.feature.h * 1.5, T.feature.hw * 2.6), yaw: ahead + 0.4, pitch: 0.1 } } : {}),
      slipway: { ...at(-24, 6, 4), span: 70, yaw: ahead - 0.3, pitch: 0.3 },
      ...(slip ? { ship: { ...slip.frame.ship(0, 5, 2), span: 30, yaw: slip.frame.yaw + Math.PI / 2 - 0.35, pitch: 0.3 }, stern: { ...slip.frame.ship(0, 4, -6), span: 28, yaw: slip.frame.yaw + Math.PI - 0.5, pitch: 0.2 } } : {}),
      beach: { ...at(-42, 7, 3), span: 52, yaw: ahead - 0.2, pitch: 0.25 },
    });
    if (T.style === 'eastern') Object.assign(PLACES, eastPlaces(I, T));
    // the far harbour's gate in the water (from the way in, and `mouth` close by, looking through it to the piers) and the house on its hill
    const G = T.things.find((Th) => Th.kind === 'greatGate');
    if (G) Object.assign(PLACES, {
      feature: { x: G.x, y: 13, z: G.z, span: 50, yaw: ahead + 0.45, pitch: 0.06 }, mouth: { x: G.x, y: 9, z: G.z, span: 34, yaw: ahead + 0.08, pitch: 0.02 },
      piers: { x: (G.x + foot.x) / 2, y: 3, z: G.z, span: 78, yaw: ahead + 0.7, pitch: 0.38 },
    });
    if (T.house) Object.assign(PLACES, { house: { ...of(T.house, 3.4), span: 24, yaw: ahead + 0.35, pitch: 0.16 }, garden: { ...of(T.house, 1.5), span: 19, yaw: ahead - 0.35, pitch: 0.42 }, hill: { ...of(T.house, 1), span: 70, yaw: ahead + 0.12, pitch: 0.08 } });
    if (T.cottage) PLACES.cottage = { ...of(T.cottage, 2), span: 34, yaw: ahead + 0.35, pitch: 0.22 };
    if (T.lighthouse) PLACES.light = T.light ? { x: T.light.x, y: T.light.y * 0.55 + H(T.light.x, T.light.z) * 0.45, z: T.light.z, span: Math.max(44, T.light.y * 1.6), yaw: ahead + 0.5, pitch: 0.12 } : { x: T.lighthouse.x, y: H(T.lighthouse.x, T.lighthouse.z) + 7, z: T.lighthouse.z, span: 44, yaw: ahead + 0.5, pitch: 0.12 };
    // Saltmarsh's salt pans, and Driftwood Landing's houses on piles and their boardwalk
    const pans = T.things.filter((Th) => Th.kind === 'saltPan');
    if (pans.length) { const P = pans[Math.floor(pans.length / 2)]; PLACES.pans = { x: P.x, y: P.y + 2, z: P.z, span: 46, yaw: ahead + 0.35, pitch: 0.35 }; }
    const piles = T.lots.filter((K) => K.role === 'stilts');
    if (piles.length) { const K = piles[Math.floor(piles.length / 2)]; PLACES.stilts = { ...of(K, 1), span: 52, yaw: ahead + 0.45, pitch: 0.16 }; }
    // Lanternfall's stair from beside its foot, looking up it to the chapel; Windrest's five mills along their ridge
    if (T.feature?.kind === 'lanternStair') { const d = (QUAY.d[1] + T.feature.d) / 2; PLACES.stair = { ...at(0, d, 4), span: T.feature.d * 1.05, yaw: ahead + 0.35, pitch: 0.2 }; }
    const mills = T.lots.filter((K) => K.kind === 'windmills');
    if (mills.length) { const K = mills[Math.floor(mills.length / 2)]; PLACES.mills = { ...of(K, 6), span: 92, yaw: ahead + 0.3, pitch: 0.12 }; }
  }
  let at = q.at || 'town';
  if (!PLACES[at]) { warnings.push(`at=${at} is not a place in ${I.name} (${Object.keys(PLACES).join(', ')})`); at = 'town'; }
  const cost = S.anims.find((A) => A.town)?.town.cost[lod];
  const away = lod === 'far' ? { x: I.x + dir[0] * 2000, z: I.z + dir[1] * 2000 } : null;   // the glow over the town shows from far off
  return {
    group: root, ground: 'sea', warnings, spot: PLACES[at], ...frames, town: T,
    note: `${I.name}${q.at ? ', ' + at : ''}${T && cost ? `: ${T.lots.length} buildings; by count ${cost.calls} draws, ${Math.round(cost.triangles)} triangles (${lod})` : ''}`,
    update(dt, t, env) {
      S.animate(t, env.night, away, { dayT: env.dayT, wind: env.wind, dim: env.dim ?? 1, restore });
      if (boat) { boat.relWind = 1.8; boat.efficiency = 0; boat.wakeMat.uniforms.uLight.value.copy(env.light); boat.animate(dt, t, { angle: 0, strength: 0.85 }, 1, env.night, values); }
    },
    dispose() { for (const [F, r] of [...S.built]) S.destroy(F, r); boat?.dispose(); },
  };
}

// Frostspire as seen from the sea (sea-spire.js), on a plain cone that stands
// in for the island. `at` picks a close look for the `spot` view.
const SPIRE_SEA_PLACES = ['island', 'spire', 'tooth', 'glacier', 'cliff', 'aurora'];
function spire(q, stage) {
  initProps();
  const warnings = [], R = 300, PEAK = 300;
  // the island's own shape (world.js, islandHeight), without its lumps
  const ground = (x, z) => { const s = 1 - Math.hypot(x, z) / R; return s <= 0 ? Math.max(-40, s * 43) : PEAK * Math.pow(s, 2.4) + 1.3 * Math.min(1, s * 10); };
  const M = buildSeaSpire({ ground, peak: ground(0, 0), glowMap: glowTexture() });
  const cone = new THREE.PlaneGeometry(R * 2.2, R * 2.2, 120, 120).rotateX(-Math.PI / 2);
  { const p = cone.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.max(-8, ground(p.getX(i), p.getZ(i)))); }
  cone.computeVertexNormals();
  const coneMat = new THREE.MeshLambertMaterial({ color: '#e6edf7' });
  M.group.add(new THREE.Mesh(cone, coneMat));
  stage.add(M.group);
  const tx = Math.cos(SPIRE_SEA.toothA) * SPIRE_SEA.toothR, tz = Math.sin(SPIRE_SEA.toothA) * SPIRE_SEA.toothR, mid = M.glacier[Math.floor(M.glacier.length / 2)];
  const PLACES = {
    island: { x: 0, y: 210, z: 0, span: 760, yaw: Math.PI + 0.5, pitch: 0.1 },   // as you come from Port Haven
    spire: { x: 8, y: PEAK + 30, z: 0, span: 330, yaw: Math.PI + 0.35, pitch: 0.12 },
    tooth: { x: tx, y: ground(tx, tz) + 50, z: tz, span: 170, yaw: Math.PI + 0.9, pitch: 0.2 },
    glacier: { x: mid.x, y: mid.y, z: mid.z, span: 260, yaw: Math.PI + 0.7, pitch: 0.45 },
    cliff: { x: M.mouth.x, y: 10, z: M.mouth.z, span: 110, yaw: Math.PI + 0.5, pitch: 0.18 },
    aurora: { x: 0, y: PEAK + 130, z: 0, span: 1150, yaw: Math.PI + 0.5, pitch: 0.03 },
  };
  let at = q.at || 'island';
  if (!PLACES[at]) { warnings.push(`at=${at} is not a place here (${Object.keys(PLACES).join(', ')})`); at = 'island'; }
  return {
    group: M.group, ground: 'sea', warnings, spot: PLACES[at], note: q.at ? at : undefined,
    update(dt, t, env) { M.update(t, env.night); },
    dispose() { M.dispose(); cone.dispose(); coneMat.dispose(); },
  };
}

// The living sea (sea-life.js, sea-wonders.js, sea-ambient.js, ghost-ship.js):
// `kind` picks one. The animals stand on the floor, whole, so the parts the sea
// hides in the game can be checked; the ghost ship, the iceberg and the
// waterspout stand in the sea, as they do there. (The glowing bloom is drawn
// by the ocean itself, so it can only be looked at in the game.) The castaway's
// sandbar (sea-castaway.js) stands in the sea too: `who` is who is on it (a
// roster id from castaways.js, or `fisher`), `fire=1` lights the afternoon
// fire; `fishing` is the fishing boat that comes for them and `goat` the goat.
const SEALIFE = ['whale', 'dolphin', 'turtle', 'gull', 'fish', 'bottle', 'berg', 'spout', 'ghost', 'sandbar', 'fishing', 'goat'];
export const CASTAWAY_WHO = [...ROSTER.map((R) => R.id), 'fisher'];
function sealife(q, stage) {
  initProps();
  const warnings = [];
  let kind = q.kind || 'whale';
  if (!SEALIFE.includes(kind)) { warnings.push(`kind=${kind} is not sea life (${SEALIFE.join(', ')})`); kind = 'whale'; }
  if (kind === 'sandbar') {
    if (q.who && !whoById(q.who)) warnings.push(`who=${q.who} is not a castaway (${CASTAWAY_WHO.join(', ')})`);
    const who = q.who === 'fisher' ? whoAt(ROSTER.length) : whoById(q.who) || ROSTER[0];
    const S = new Sandbar(stage, () => who), toCamera = { x: 64, z: 76, heading: 0, speed: 0 }; // (they face the camera: VIEWS.quarter)
    const ctx = { boat: toCamera, dayT: q.fire === '1' ? 0.65 : 0.45 };
    S.start({ at: { x: 0, z: 0 }, rng: () => 0.5, boat: toCamera });
    S.angle = 0.7 + Math.PI / 2; S.group.rotation.y = S.angle; // (the spit across the view: the post at one end, not in front of them)
    S.update(0.016, ctx);
    // the views frame the people and the post, not the whole spit and its foam
    const frame = new THREE.Mesh(new THREE.BoxGeometry(7, 2.8, 7), new THREE.MeshBasicMaterial({ visible: false }));
    frame.position.y = 1.4;
    stage.add(frame);
    return {
      group: frame, ground: 'sea', warnings, look: { y: 1.4 },
      update(dt) { S.life = 999; S.update(dt, ctx); },
      dispose() { S.stop(); frame.geometry.dispose(); for (const o of [frame, S.group, ...S.people.map((e) => e.root), S.goat?.group]) o?.removeFromParent(); },
    };
  }
  if (kind === 'fishing' || kind === 'goat') {
    const M = kind === 'fishing' ? buildFishingBoat() : buildGoat();
    if (kind === 'fishing') M.group.position.y = -0.2;
    stage.add(M.group);
    return { group: M.group, ground: kind === 'fishing' ? 'sea' : 'floor', warnings, look: { y: kind === 'fishing' ? 1.5 : 0.6 }, dispose() { M.group.traverse((o) => o.geometry?.dispose()); } };
  }
  if (kind === 'ghost') {
    const G = buildGhostShip();
    G.setFade(1);
    stage.add(G.group);
    return {
      group: G.group, ground: 'sea', warnings, look: { y: 8 },
      update(dt, t) { G.setFade(1, t); },
      dispose() { G.group.traverse((o) => o.material?.dispose()); }, // her geometry is shared with the game's
    };
  }
  if (kind === 'dolphin' || kind === 'turtle' || kind === 'fish') {
    const D = kind === 'dolphin' ? buildDolphin() : kind === 'turtle' ? buildTurtle() : buildFish();
    D.position.y = kind === 'fish' ? 0.2 : 0.5;
    stage.add(D);
    return { group: D, ground: 'floor', warnings, look: { y: D.position.y }, dispose() {} }; // shared geometry
  }
  if (kind === 'gull') {
    const G = buildGull();
    G.group.position.y = 1;
    stage.add(G.group);
    return {
      group: G.group, ground: 'floor', warnings, look: { y: 1 },
      update(dt, t) { const a = Math.sin(t * 5) * 0.45; G.wings[0].rotation.z = a; G.wings[1].rotation.z = -a; },
      dispose() {},
    };
  }
  if (kind === 'bottle') {
    const B = buildBottle();
    B.tilt.rotation.z = 0.95;
    B.group.position.y = 0.6;
    B.glint.scale.setScalar(1.6);
    stage.add(B.group);
    return { group: B.group, ground: 'floor', warnings, look: { y: 0.6 }, dispose() { B.glint.material.dispose(); } };
  }
  if (kind === 'berg' || kind === 'spout') {
    const M = kind === 'berg' ? buildIceberg() : buildWaterspout();
    stage.add(M.group);
    return {
      group: M.group, ground: 'sea', warnings, look: { y: kind === 'berg' ? 6 : 30 },
      update(dt) { if (M.funnel) M.funnel.rotation.y -= dt * 3.4; },
      dispose() { M.group.traverse((o) => o.geometry?.dispose()); },
    };
  }
  const W = buildWhale();
  W.group.position.y = -new THREE.Box3().setFromObject(W.group).min.y + 0.1; // belly on the floor, whatever her size
  stage.add(W.group);
  return {
    group: W.group, ground: 'floor', warnings, look: { y: W.group.position.y },
    update(dt, t) { W.tail.rotation.x = Math.sin(t * 1.5) * 0.22; },
    dispose() { W.group.traverse((o) => o.geometry?.dispose()); },
  };
}

// A firework (fireworks/shells.js, drawn by fireworks/sky.js), held still over a ship
// for scale. `kind` is the shell; `seed` another of the same kind; `color` a colour of
// its own; `age` the seconds after the burst to hold it at (unless said, its best
// moment), or `age=loop` to play the rocket and the burst round and round; `low=1` the
// fewer sparks of Low quality; `ship=0` leaves the ship out. The sea is lit as it is the
// moment the shell bursts. Look at it with `view=spot`: from low on the water, as in the game.
const FIREWORK_KINDS = [...KINDS, ...SPECIALS];
function fireworks(q, stage) {
  const warnings = [];
  let kind = q.kind || 'peony';
  if (!FIREWORK_KINDS.includes(kind)) { warnings.push(`kind=${kind} is not a firework (${FIREWORK_KINDS.join(', ')})`); kind = 'peony'; }
  if (q.color && !COLORS[q.color]) warnings.push(`color=${q.color} is not a colour (${Object.keys(COLORS).join(', ')})`);
  const group = new THREE.Group();
  stage.add(group);
  let boat = null, values = null;
  if (q.ship !== '0') {
    boat = new Boat(group, { npc: true });
    const levels = Object.fromEntries(UPGRADES.map((U) => [U.key, 2]));
    values = Object.fromEntries(UPGRADES.map((U) => [U.key, upgradeValue(levels, U.key)]));
    boat.applyUpgrades(levels, values);
    boat.setAnchor('none');
    boat.place(0, 0, 0);
    boat.lookYaw = 0;
    boat.sailLevel = 1; boat.sailVis = 0.55;
  }
  // (an unseen box the size of the whole show, so the fitted cameras frame the burst and not just the ship)
  const H = FIREWORKS.height, T = FIREWORKS.rise, k = boat?.sizeScale || 1;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(84, H + 38, 20).translate(0, (H + 38) / 2, 0), new THREE.MeshBasicMaterial({ visible: false }));
  group.add(frame);
  const sky = new FireworkSky(group, { low: q.low === '1' });
  const from = { x: 0, y: 1.3 * k, z: -3.3 * k }, at = { x: 0, y: H, z: 0 };
  const rocket = makeRocket({ seed: int(q.seed, 7), height: H - from.y, dz: -from.z, detail: sky.detail });
  const shell = makeShell(kind, { seed: int(q.seed, 7), color: q.color, detail: sky.detail, face: 0 });
  const loop = q.age === 'loop', age = loop ? 0 : clamp(num(q.age, shell.peak), 0, shell.life + 6);
  const light = () => {
    sky.clear();
    sky.clock = 0;
    sky.add(rocket, from, 0);
    sky.add(shell, at, T);
    sky.light(at, shell.light, loop ? T : T + age - 0.06);
  };
  light();
  let round = 0;
  return {
    group, ground: 'sea', warnings, boat, look: { y: 3.5 },
    spot: { x: 0, y: (H + 30) / 2, z: 0, span: H + 52, yaw: 0, pitch: -0.2 },
    note: `${kind} (${shell.color}), ${shell.count} points${loop ? '' : `, ${age} s after the burst`}`,
    update(dt, t, env) {
      if (boat) { boat.relWind = 1.8; boat.wakeMat.uniforms.uLight.value.copy(env.light); boat.animate(dt, t, { angle: 0, strength: 0.85 }, 1, env.night, values); }
      const period = T + shell.life + 1.2;
      if (loop && Math.floor(t / period) !== round) { round = Math.floor(t / period); light(); }
      sky.clock = loop ? t % period : T + age;
      sky.update(0, { night: env.night, wind: { x: 5, z: 1.5 }, light: env.light });
    },
    dispose() { sky.dispose(); boat?.dispose(); frame.geometry.dispose(); frame.material.dispose(); },
  };
}

// A generated island level: `biome`, `seed`, `r` (island radius) and `dist`
// (metres from Port Haven, which sets how hard it is). With `kind=arch&n=0`,
// one of its pieces on its own. `gust=calm|warn|blow` holds a cold island's
// gusts at one point of their round (otherwise they come and go as it plays).
// `critter=alert|snap|sulk|hang|dive` holds its first crab or gull at one
// moment, with an explorer standing where it happens (otherwise they go
// about on their own: the crabs walk their lines and the gulls circle).
// `name=Mist Islet` is a real island's level instead, by the plan, the moves and
// the set piece the world gives it, landed on facing home, or `from` degrees round.
const CRITTER_POSES = ['alert', 'snap', 'sulk', 'hang', 'dive'];
/** The level's crabs and gulls (critters.js) run on to the moment `pose` names; returns them and where the explorer stands. */
function poseCritters(lv, pose) {
  const cr = new Critters(lv, ASHORE), DT = 1 / 60;
  const c = cr.crabs[0], g = cr.gulls[0];
  const me = { pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, yaw: 0, knock() {} };
  const run = (secs, until = () => false) => { for (let k = 0; k < secs / DT && !until(); k++) cr.update(DT, me); };
  if (pose === 'hang' || pose === 'dive') {
    if (!g) return { critters: cr, me: null };
    Object.assign(me.pos, { x: g.x + g.r * 0.35, y: g.y, z: g.z + g.r * 0.2 });
    g.wait = 0;
    run(8, () => (pose === 'hang' ? g.state === 'warn' && g.t > 0.8 : g.state === 'dive' && g.u > 0.3));
    me.yaw = Math.atan2(g.px - me.pos.x, g.pz - me.pos.z);
    return { critters: cr, me };
  }
  if (!c) return { critters: cr, me: null };
  // in front of the middle of its line (the side the close-up looks from)
  const nx = (c.bz - c.az) / c.len, nz = -(c.bx - c.ax) / c.len, mx = (c.ax + c.bx) / 2, mz = (c.az + c.bz) / 2;
  const at = (d) => Object.assign(me.pos, { x: mx + nx * d, y: c.y, z: mz + nz * d });
  at(1.7);
  me.yaw = Math.atan2(-nx, -nz);
  run(3);
  if (pose !== 'alert') { at(0.3); run(1, () => c.snap > 0); at(1.9); }
  if (pose === 'sulk') run(8, () => c.state === 'sulk');
  return { critters: cr, me, alone: pose === 'sulk' }; // (sulking, it is at the far end of its line: on its own)
}

function level(q, stage) {
  initProps();
  const warnings = [];
  const dist = num(q.dist, 2500);
  // (biome=russet: a russet isle past the edge of the chart, 24.4: a temperate island with I.russet)
  const russet = q.biome === 'russet';
  const real = q.name ? (galleryWorld ||= new World(WORLD_SEED)).islands.find((J) => J.name === q.name && ordinaryIsland(J)) : null;
  if (q.name && !real) warnings.push(`name=${q.name} is not an ordinary island`);
  // (far=<number>: an ordinary island of the far sea, landed on from the way in or `from` round from there)
  const away = q.far != null ? farSea().islands.find((J) => J.id === int(q.far, -1) && ordinaryIsland(J)) : null;
  if (q.far != null && !away) warnings.push(`far=${q.far} is not an ordinary island of the far sea`);
  const I = real || away || { id: 1, name: 'gallery', seed: int(q.seed, 4401), x: dist, z: 0, r: num(q.r, 120), biome: russet ? 'temperate' : q.biome || 'temperate', russet, landmark: null };
  const opts = { quality: 'high', landingAngle: real || away ? Math.atan2((away ? FAR.wayIn.z : 0) - I.z, (away ? FAR.wayIn.x : 0) - I.x) + (num(q.from, 0) * Math.PI) / 180 : Math.PI / 2 };
  // (plan=ring|twin|islets|spine|horn|cove|tower|terraces|gorge|sinkhole|falls: laid out by that plan)
  if (q.plan && !PLANS[q.plan]) warnings.push(`plan=${q.plan} is not one of ${Object.keys(PLANS).join(', ')}`);
  else if (q.plan) opts.plan = q.plan;
  // (move=ladder|vine|boulder: the island is about that move, as world.js hands them out; its plan lays it where it can)
  if (q.move && !MOVES.includes(q.move)) warnings.push(`move=${q.move} is not one of ${MOVES.join(', ')}`);
  else if (q.move) opts.moves = [q.move];
  // (piece=windmill|…: its set piece, set-pieces.js)
  if (q.piece && !SET_PIECES[q.piece]) warnings.push(`piece=${q.piece} is not one of ${SET_KINDS.join(', ')}`);
  else if (q.piece) opts.piece = q.piece;
  if (q.kind) {
    const L = layoutLevel(I, opts);
    const { holder, geo } = onePiece(L.pieces, q, (p) => pieceParts(p), warnings);
    stage.add(holder);
    return { group: holder, ground: 'floor', warnings, note: holder.userData.note, dispose() { geo.dispose(); } };
  }
  const lv = generateLevel(I, opts);
  stage.add(lv.group);
  // (its boulders and their grooves, drawn as the game draws them: ashore.js)
  // (sunk=1: each one a bridge pushed home, down in its gap)
  const rolled = lv.boulders?.length ? new Boulders(lv, ASHORE) : null;
  if (rolled && q.sunk === '1') for (const st of rolled.list) if (st.b.edge != null) rolled.place(st, st.G.len);
  const bArt = rolled ? buildBoulders(rolled) : null;
  if (bArt) lv.group.add(bArt.group);
  // (its vines, hanging still: ashore.js draws them the same way)
  const vArt = lv.vines?.length ? buildVines(lv.vines) : null;
  if (vArt) lv.group.add(vArt.group);
  // (and its ladders)
  const lArt = lv.ladders?.length ? buildLadders(lv.ladders) : null;
  if (lArt) lv.group.add(lArt.group);
  const GUSTS = { calm: { state: 'calm', k: 0, stir: 0 }, warn: { state: 'warn', k: 0, stir: 0.8 }, blow: { state: 'blow', k: 1, stir: 1 } };
  if (q.gust && !GUSTS[q.gust]) warnings.push(`gust=${q.gust} is not one of ${Object.keys(GUSTS).join(', ')}`);
  const hazards = GUSTS[q.gust] ? { gusts: (lv.gusts || []).map(() => GUSTS[q.gust]) } : null;
  if (q.critter && !CRITTER_POSES.includes(q.critter)) warnings.push(`critter=${q.critter} is not one of ${CRITTER_POSES.join(', ')}`);
  const held = CRITTER_POSES.includes(q.critter) ? poseCritters(lv, q.critter) : null;
  let ex = null;
  if (held?.me && !held.alone) {
    ex = new Explorer(DEFAULT_PROFILE);
    ex.setPose('ground');
    ex.root.position.set(held.me.pos.x, held.me.pos.y, held.me.pos.z);
    ex.root.rotation.y = held.me.yaw;
    ex.update(1e-4, 0, { footSpeed: 0, grounded: true, vy: 0, turn: 0, lookRel: 0, windRel: Math.PI, windStrength: 0.3 });
    lv.group.add(ex.root);
  }
  const PLACES = levelPlaces(lv.layout);
  // (inside its cave, as the game's own camera shows it: cave-view.js; `n=1` its second)
  // (or on its way up a waterfall: swim-view.js)
  const shot = CAVE_STOPS.includes(q.at) ? caveShot(lv, q.at, int(q.n, 0), q.tall === '1') : SWIM_STOPS.includes(q.at) ? swimShot(lv, q.at, q.tall === '1') : null;
  if (shot) {
    PLACES[q.at] = shot.spot;
    ex = new Explorer(DEFAULT_PROFILE);
    ex.setPose('ground');
    ex.root.position.set(shot.me.x, shot.me.y, shot.me.z);
    ex.root.rotation.y = shot.me.yaw;
    for (let k = 0; k < (shot.swim ? 40 : 1); k++) ex.update(shot.swim ? 1 / 60 : 1e-4, 0, { footSpeed: 0, grounded: true, vy: 0, turn: 0, lookRel: 0, windRel: Math.PI, windStrength: 0.1, swim: shot.swim });
    lv.group.add(ex.root);
  }
  let at = q.at || 'cliff';
  if (!PLACES[at]) { warnings.push(`at=${at} is not a place here (${Object.keys(PLACES).join(', ')})`); at = Object.keys(PLACES)[0]; }
  // (a crab or a gull held at a moment: close on it and whoever it is after)
  if (held?.alone && at === 'crab') { const c = held.critters.crabs[0]; Object.assign(PLACES.crab, { x: c.x, z: c.z }); }
  else if (held?.me && at === 'crab') { const c = held.critters.crabs[0], m = held.me.pos; Object.assign(PLACES.crab, { x: (c.x + m.x) / 2, z: (c.z + m.z) / 2, y: c.y + 0.75, span: Math.hypot(c.x - m.x, c.z - m.z) + 2.6 }); }
  if (held?.me && at === 'gull') { const g = held.critters.gulls[0], m = held.me.pos; Object.assign(PLACES.gull, { x: (g.px + m.x) / 2, y: (g.py + m.y) / 2 + 0.7, z: (g.pz + m.z) / 2, span: Math.hypot(g.px - m.x, g.py - m.y, g.pz - m.z) + 3 }); }
  return { group: lv.group, ground: 'sea', warnings, shoal: shoalOf(lv), calm: lv.calm, spot: PLACES[at], note: `${lv.layout.biome}, ${lv.layout.tier}${q.at ? ', ' + at : ''}`,
    // (a volcanic island's lava flows and bubbles, and its vents steam; a cold one's pennants fly and its snow falls)
    // (and every island's crabs walk their lines and its gulls circle, unless held)
    update: lv.update ? (dt, t, env) => lv.update(dt, t, { night: env.night, hazards, critters: held?.critters, swims: shot?.swims, swim: shot?.swim, ...(shot && { pos: shot.me, eye: shot.eye }) }) : undefined, dispose() { ex?.dispose(); bArt?.dispose(); vArt?.dispose(); lArt?.dispose(); lv.dispose(); } };
}

/**
 * Close-ups of a generated level for the `spot` view, each looked at from
 * outside the island: the moat crossing, the start of the climbs up cliff 1
 * and the mesa, the chest's branch, and the top (on a volcano, the crater
 * and the outcrop over it); on a cold island its first gust of wind and its
 * frozen pond; the first crab, from in front of its line, the first
 * gull's patch, and Climb's rock arch over a meadow walk.
 */
function levelPlaces(L) {
  const main = L.pieces.filter((p) => p.route === 'main' && p.kind !== 'vista');
  const out = {};
  const around = (ps, pad) => {
    if (!ps.length) return null;
    const x = ps.reduce((s, p) => s + p.cx, 0) / ps.length, z = ps.reduce((s, p) => s + p.cz, 0) / ps.length;
    const y = ps.reduce((s, p) => s + p.top, 0) / ps.length;
    const span = Math.max(...ps.map((p) => Math.hypot(p.cx - x, p.cz - z) + (p.r || p.hx))) * 2 + pad;
    const a = Math.atan2(z, x);
    return { x, y: y + 0.5, z, span, yaw: Math.atan2(Math.cos(a), Math.sin(a)), pitch: 0.35 };
  };
  out.moat = around(main.filter((p) => p.base === -2.4), 3);
  const climb = main.filter((p) => p.base !== -2.4);
  if (L.T.coast) {
    // a level that follows its coast: the whole of it from the side you land on, the landing, the first of the way up and the last of it
    const a = Math.atan2(L.spawn.z, L.spawn.x), yaw = Math.atan2(Math.cos(a), Math.sin(a));
    out.whole = { x: 0, y: 3, z: 0, span: L.T.E * 1.5, yaw, pitch: 0.75 };
    out.landing = { x: L.spawn.x, y: L.spawn.y + 1, z: L.spawn.z, span: 16, yaw, pitch: 0.3 };
    // (the beach as you stand on it: along the shore past the barrels and the crate by the rowboat, and close on them)
    const R = L.rowboat, bc = Math.cos(-R.rot), bs = Math.sin(-R.rot), bx = R.x - 2.1 * bc - 0.8 * bs, bz = R.z - 2.1 * bs + 0.8 * bc;
    out.beach = { x: bx, y: L.spawn.y + 1.3, z: bz, span: 9, yaw: yaw - 1.15, pitch: 0.16 };
    out.sand = { x: bx, y: L.spawn.y + 0.35, z: bz, span: 3.6, yaw: yaw - 0.75, pitch: 0.32 };
    out.cliff = around(main.slice(0, 5), 5);
    out.mesa = around(main.slice(-5), 5);
    // (a plan for round islands: its first fall, a tower's battlements, the sinkhole's pool or the ravine, or the terraces)
    const F = L.inland?.falls[0], M = L.inland?.merlons, X = L.T.cuts?.[0], look = (x, z) => { const a2 = Math.atan2(z, x); return Math.atan2(Math.cos(a2), Math.sin(a2)); };
    if (F) out.feature = { x: F.x + Math.cos(F.a) * 1.5, y: (F.top + Math.max(F.bottom, 0)) / 2, z: F.z + Math.sin(F.a) * 1.5, span: F.top - Math.max(F.bottom, 0) + 7, yaw: Math.atan2(Math.cos(F.a), Math.sin(F.a)), pitch: 0.3 };
    else if (M?.length) { const mx = M.reduce((t, m) => t + m.x, 0) / M.length, mz = M.reduce((t, m) => t + m.z, 0) / M.length; out.feature = { x: mx, y: M[0].y + 0.5, z: mz, span: 14, yaw: look(mx, mz), pitch: 0.45 }; }
    else if (X && !X.pts) out.feature = { x: X.x, y: 2, z: X.z, span: X.hole * 2 + 6, yaw: look(L.spawn.x, L.spawn.z), pitch: 0.7 };
    // (a Horn's break in its arm, cut from sea to sea: down the channel, a little to one side)
    else if (X?.t) out.feature = { x: X.q.x, y: 2, z: X.q.z, span: 30, yaw: Math.atan2(-X.t.z, X.t.x) + 0.45, pitch: 0.55 };
    else if (X?.pts) { const [px, pz] = X.pts[2]; out.feature = { x: px, y: 3, z: pz, span: 34, yaw: Math.atan2(X.pts[3][0] - X.pts[1][0], X.pts[3][1] - X.pts[1][1]), pitch: 0.4 }; }
    else if (L.inland && L.T.hills.length) { const H = L.T.hills[0]; out.feature = { x: H.x, y: H.top, z: H.z, span: H.Rmax * 2, yaw: look(L.spawn.x - H.x, L.spawn.z - H.z), pitch: 0.45 }; }
    // (its first boulder, side-on from outside the island: its groove and what it serves)
    const b = (L.boulders || [])[0];
    if (b) {
      const [s0, s1] = [b.track[0], b.track[b.track.length - 1]], V = b.serves, mx = (s0[0] + V.x) / 2, mz = (s0[1] + V.z) / 2;
      const ul = Math.hypot(V.x - s0[0], V.z - s0[1]) || 1, nx = -(V.z - s0[1]) / ul, nz = (V.x - s0[0]) / ul, sg = nx * mx + nz * mz < 0 ? -1 : 1;
      out.boulder = { x: mx, y: Math.max(b.y, V.y) + 0.5, z: mz, span: Math.max(ul, Math.hypot(s1[0] - s0[0], s1[1] - s0[1])) + 7, yaw: Math.atan2(nx * sg, nz * sg), pitch: 0.4 };
    }
    // (its first cave: its mouths from outside; inside it is cave-view.js's)
    const cv = (L.caves || [])[0];
    if (cv) {
      const from = (p, way, o) => ({ x: p.x, y: cv.y + 1.4, z: p.z, span: 6, yaw: Math.atan2(-p.tx * way, -p.tz * way), pitch: 0.12, ...o }), P = cv.pts, last = P[P.length - 1];
      out.cave = from(P[0], 1, { span: 9, pitch: 0.2 });
      // (one behind a waterfall: from out over the ledge, a little to one side)
      if (cv.blind) Object.assign(out.cave, { span: 7, yaw: out.cave.yaw + 0.35, pitch: 0.28 });
      if (!cv.blind) out.caveout = from(last, -1, { span: 9, pitch: 0.2 });
    }
    const l = (L.ladders || [])[0];
    if (l) out.ladder = { x: l.x, y: (l.y0 + l.y1) / 2, z: l.z, span: (l.y1 - l.y0) + 5, yaw: l.rot, pitch: 0.15 };
    // (its first notch crossed by ladder: from its open side, a little from above; and from its floor, at the ladder out)
    const S = L.T.hills.find((H) => H.low);
    if (S) {
      const Z = L.T.hills[S.joins[1]], A = L.T.hills[S.joins[0]], n = L.T.inland(S.x, S.z), ax = Z.x - A.x, az = Z.z - A.z, al = Math.hypot(ax, az), sg = -az * n.x + ax * n.z > 0 ? -1 : 1;
      out.notch = { x: S.x, y: S.top + 1, z: S.z, span: 17, yaw: Math.atan2((-az / al) * sg, (ax / al) * sg) + 0.25, pitch: 0.42 };
      const u = L.ladders.filter((l) => Math.abs(l.y0 - S.top) < 0.05).pop();
      if (u) out.notchout = { x: u.x, y: (u.y0 + u.y1) / 2, z: u.z, span: (u.y1 - u.y0) + 5, yaw: u.rot, pitch: 0.5 };
    }
    // (its first vines and the frame they hang from, from the side the game's camera takes, a little along the way)
    const vs = [], v0 = (L.vines || [])[0];
    for (let v = v0; v; v = L.vines.find((w) => w.id === v.next)) vs.push(v);
    if (v0) {
      const w = vs[vs.length - 1], s = v0.view || 1, cx = -v0.dz * s + v0.dx * 0.45, cz = v0.dx * s + v0.dz * 0.45;
      out.vine = { x: (v0.x + w.x) / 2, y: v0.y - v0.grip * 0.55, z: (v0.z + w.z) / 2, span: Math.hypot(w.x - v0.x, w.z - v0.z) + v0.len + 6, yaw: Math.atan2(cx, cz), pitch: 0.2 };
      out.vinetop = { x: v0.x + v0.dz * s * 1.1, y: v0.y - 0.4, z: v0.z - v0.dx * s * 1.1, span: 7, yaw: Math.atan2(cx, cz), pitch: 0.3 };
    }
  } else {
    out.cliff = around(climb.filter((p) => p.top <= L.T.h1 + 0.1).slice(0, 4), 3);
    out.mesa = around(climb.filter((p) => p.top > L.T.h1 + 0.1).slice(0, 4), 3);
  }
  const chest = L.branches.find((b) => b.name === 'chest');
  if (chest) out.chest = { ...around(chest.nodes.filter((n) => n.piece).map((n) => n.piece), 4), y: (chest.tree.base + chest.tree.top) / 2 };
  const G = (L.gusts || [])[0];
  if (G) { const a = Math.atan2(G.z, G.x); out.gust = { x: G.x, y: G.y + 1.2, z: G.z, span: G.along * 2 + 7, yaw: Math.atan2(Math.cos(a), Math.sin(a)), pitch: 0.3 }; }
  const P = (L.ponds || [])[0];
  if (P) { const a = Math.atan2(P.z, P.x); out.pond = { x: P.x, y: P.y + 0.5, z: P.z, span: P.r * 2 + 5, yaw: Math.atan2(Math.cos(a), Math.sin(a)), pitch: 0.5 }; }
  const C = L.critters.crabs[0];
  if (C) out.crab = { x: C.ax + (C.bx - C.ax) * C.start, y: C.y + 0.4, z: C.az + (C.bz - C.az) * C.start, span: 3.4, yaw: Math.atan2(C.bz - C.az, -(C.bx - C.ax)) + 0.9, pitch: 0.3 };
  const A = (L.arches || [])[0];
  if (A) out.arch = { x: A.x, y: A.y + 3.5 * A.s, z: A.z, span: 18 * A.s, yaw: A.rot + 0.5, pitch: 0.4 };
  const B = L.critters.gulls[0];
  if (B) { const a = Math.atan2(B.z, B.x) + 0.5; out.gull = { x: B.x, y: B.y + ASHORE.critter.gull.height * 0.85, z: B.z, span: B.r * 2 + 1, yaw: Math.atan2(Math.cos(a), Math.sin(a)), pitch: 0.12 }; }
  // (its set piece, from where you stand to look at it)
  const S = L.piece;
  if (S) { const a = Math.atan2(S.stand.z - S.z, S.stand.x - S.x) + 0.3; out.piece = { x: S.x, y: S.y + SET_PIECES[S.kind].tall * 0.45, z: S.z, span: SET_PIECES[S.kind].tall + 5, yaw: Math.atan2(Math.cos(a), Math.sin(a)), pitch: 0.2 }; }
  { const a = Math.atan2(L.summit.z, L.summit.x) + 0.8; out.top = { x: L.T.coast ? L.summit.x : 0, y: L.summit.y - 1, z: L.T.coast ? L.summit.z : 0, span: (L.T.coast ? 14 : L.T.S2) * 2.2, yaw: Math.atan2(Math.cos(a), Math.sin(a)), pitch: 0.7 }; }
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v));
}

export const SUBJECTS = { outfit, ship, prop, rowboat, tree, arch, temple, volcano, eruption, island, town, kit, spire, wreck, grove, archway, ruins, cinderhorn, frostspire, ridge, tumbledown, oldsaltmarsh, level, sealife, fireworks, aurora: auroraView, flower: flowerView, piece: pieceView, kraken: krakenView, pacer: pacerView, avalanche: (q, stage) => avalancheView(q, stage, profileFrom), yeti: yetiView, site: siteView };
// a dive (Phase 23.3: dive-view.js), with a ship of some tier moored overhead, her sails furled
SUBJECTS.dive = (q, stage) => diveView(q, stage, (to, tier) => {
  const boat = new Boat(to, {}), levels = Object.fromEntries(UPGRADES.map((U) => [U.key, clamp(tier, 0, MAX_TIER)]));
  const values = Object.fromEntries(UPGRADES.map((U) => [U.key, upgradeValue(levels, U.key)])), wind = { angle: 0, strength: 0.3 };
  boat.applyUpgrades(levels, values);
  boat.place(0, 0, 0.6);
  boat.lookYaw = 0;
  return { boat, animate(dt, t, env) { boat.relWind = 1.8; boat.efficiency = 0; boat.wakeMat.uniforms.uLight.value.copy(env.light); boat.animate(dt, t, wind, 1, env.night, values); } };
});
// a port's town on foot (Phase 22.3: street-view.js), on the same world as `town`
// his last cairn, alone and on the far island that has it (cairn-view.js, Phase 24.5)
SUBJECTS.cairn = cairnView;
// what things are made of (surface-view.js, Phase 25.5)
SUBJECTS.surface = surfaceView;
// a town's near kit side by side (near-view.js, Phase 24.6b)
SUBJECTS.near = nearView;
SUBJECTS.street = (q, stage) => streetView(q, stage, () => (galleryWorld ||= new World(WORLD_SEED)));

// Every parameter a subject reads, so a misspelt one is reported instead of ignored.
const DRESS = [...SLOTS, ...SLOTS.map((s) => s + 'Color'), 'shirt', 'skin', 'head', 'eyeColor', 'eyeShape', 'blush', 'freckles', 'profile'];
const PARAMS = {
  outfit: [...DRESS, 'pose', 'phase', 'flutter', 'wind', 'windRel', 'dust', 'surface', 'age'],
  ship: [...DRESS, ...UPGRADES.map((U) => U.key), 'tier', 'canvas', 'anchor', 'livery', 'crew', 'aboard', 'wind', 'windRel', ...Object.keys(PAINT_PARAMS)],
  prop: ['id'],
  surface: ['kind'],
  rowboat: [],
  tree: [],
  wreck: ['sea', 'raised'],
  grove: ['kind', 'n'],
  arch: [],
  temple: ['at'],
  volcano: ['at'],
  spire: ['at'],
  eruption: ['at', 'trip', 'after', 'grown'],
  island: ['name', 'form', 'pick', 'piece', 'at', 'reported', 'tumbled'],
  town: ['port', 'at', 'low', 'lod', 'ship', 'restore', 'house'],
  kit: ['port', 'ship', 'low'],
  archway: ['kind', 'n', 'at', 'journal'],
  ruins: ['kind', 'n', 'at', 'journal'],
  cinderhorn: ['kind', 'n', 'at', 'journal'],
  frostspire: ['kind', 'n', 'at', 'journal'],
  ridge: ['at', 'data', 'deck', 'low'],
  tumbledown: ['at', 'fallen'],
  oldsaltmarsh: ['at'],
  level: ['name', 'far', 'from', 'biome', 'seed', 'r', 'dist', 'plan', 'move', 'sunk', 'piece', 'kind', 'n', 'at', 'gust', 'critter'],
  sealife: ['kind', 'who', 'fire'],
  fireworks: ['kind', 'seed', 'color', 'age', 'low', 'ship'],
  aurora: ['at', 'k', 'low', 'ship'],
  flower: ['kind', 'explorer'],
  piece: ['kind', 'explorer'],
  kraken: ['moment', 'at'],
  pacer: ['moment', 'side', 'biome', 'seed', 'r', 'dist', 'plan', 'phase'],
  avalanche: [...DRESS, 'at', 'after', 'level'],
  yeti: ['at'],
  dive: ['tall', 'turn', 'kind', 'band', 'tier', 'ship', 'at', 'low', 'who'],
};
PARAMS.street = STREET_PARAMS;
PARAMS.cairn = CAIRN_PARAMS;
PARAMS.near = NEAR_PARAMS;
PARAMS.site = SITE_PARAMS;
/** The keys in `q` that the subject `show` doesn't read (`also`: the page's own parameters). */
export function unknownParams(show, q, also) {
  const known = new Set(['show', ...(PARAMS[show] || []), ...also]);
  return Object.keys(q).filter((k) => !known.has(k));
}

const PIECE_KINDS = ['block', 'bridge', 'column', 'disc', 'ledge', 'vista', 'plank', 'stone', 'stack', 'arch', 'log', 'palm', 'pool', 'rope', 'basalt', 'vent', 'shelf', 'pine', 'floe'];
const TIERS = ['0', '1', '2', '3', '4', '5'];
const SET_KINDS = Object.keys(SET_PIECES);   // the set pieces (ashore/set-pieces.js)
/** The parameters a subject takes, as [key, choices] pairs, for the page's menus. */
export function controlsFor(show, q = {}) {
  const styles = (slot) => STYLES.filter((s) => s.slot === slot).map((s) => s.style);
  const dress = SLOTS.map((slot) => [slot, styles(slot)]);
  switch (show) {
    case 'outfit': return [...dress, ['pose', Object.keys(POSES)], ['profile', ['sable', 'grandma', ...Object.keys(CREW_PROFILES)]], ['dust', DUST], ['surface', SURFACES]];
    case 'ship': return [['tier', TIERS], ['hull', [...TIERS, 'his']], ['canvas', ['0', '1', '2']], ['anchor', ['none', '0', '1', '2', '3', '4', 'down']], ['livery', ['redwing']], ['crew', ['0']], ['aboard', ['all', ...CREW.map((M) => M.id)]],
      ...Object.entries(PAINT_PARAMS).map(([key, part]) => [key, paintsOf(LIVERY_PARTS.find((p) => p.id === part).kind).map((p) => p.id)])];
    case 'prop': return [['id', Object.keys(initProps())]];
    case 'grove': return [['kind', [...new Set(buildGroveLayout().pieces.map((p) => p.kind))]], ['n', TIERS]];
    case 'archway': return [['at', ARCHWAY_PLACES], ['journal', ['0']], ['kind', [...new Set(buildArchwayLayout().pieces.map((p) => p.kind))]], ['n', TIERS]];
    case 'temple': return [['at', TEMPLE_SEA_PLACES]];
    case 'volcano': return [['at', VOLCANO_SEA_PLACES]];
    case 'spire': return [['at', SPIRE_SEA_PLACES]];
    case 'eruption': return [['at', ERUPTION_PLACES], ['trip', ['0', '1', '2', '3']], ['after', ['1']], ['grown', ['0', '1', '2', '3']]];
    case 'island': return [['name', ISLAND_NAMES], ['form', ['round', ...Object.keys(FORMS)]], ['pick', ['0', '1', '2']], ['piece', SET_KINDS], ['at', ISLAND_PLACES]];
    case 'town': return [['port', Object.keys(PORTS)], ['at', TOWN_PLACES], ['lod', ['near', 'mid', 'far']], ['low', ['1']], ['ship', TIERS], ['restore', ['0', '1', '2', '3', '4', '5', '6']], ['house', ['0', '1', '2', '3']]];
    case 'kit': return [['port', KIT_PORTS], ['ship', TIERS], ['low', ['1']]];
    case 'cairn': return [['at', CAIRN_PLACES], ['lift', ['0.5', '1']], ['explorer', ['1']]];
    case 'near': return nearControls();
    case 'site': return siteControls();
    case 'street': return streetControls(q.port);
    case 'ruins': return [['at', TEMPLE_PLACES], ['journal', ['0']], ['kind', [...new Set(buildTempleLayout().pieces.map((p) => p.kind))]], ['n', TIERS]];
    case 'cinderhorn': return [['at', CINDER_PLACES], ['journal', ['0']], ['kind', [...new Set(buildCinderhornLayout().pieces.map((p) => p.kind))]], ['n', TIERS]];
    case 'frostspire': return [['at', FROST_PLACES], ['journal', ['0']], ['kind', [...new Set(buildFrostspireLayout().pieces.map((p) => p.kind))]], ['n', TIERS]];
    case 'tumbledown': return [['at', TUMBLE_PLACES], ['fallen', ['1']]];
    case 'oldsaltmarsh': return [['at', SALT_PLACES]];
    case 'ridge': return [['at', [...RIDGE_LEVEL_PLACES, 'data']], ['data', ['1']], ['low', ['1']]];
    case 'level': return [['biome', [...ASHORE_BIOMES, 'russet']], ['at', ['moat', 'cliff', 'mesa', 'chest', 'top', 'crab', 'gull', 'arch', 'feature', 'whole', 'landing', 'boulder', 'ladder', 'notch', 'notchout', 'vine', 'vinetop', 'piece']], ['piece', SET_KINDS], ['critter', CRITTER_POSES], ['kind', PIECE_KINDS], ['n', TIERS], ['seed', ['4401', '1121', '77', '31337']]];
    case 'sealife': return [['kind', SEALIFE], ['who', CASTAWAY_WHO], ['fire', ['1']]];
    case 'aurora': return [['at', AURORA_PLACES], ['k', ['0', '0.25', '0.5', '0.75', '1']], ['low', ['1']], ['ship', ['0']]];
    case 'flower': return [['kind', FLOWER_CHOICES], ['explorer', ['1']]];
    case 'piece': return [['kind', PIECE_CHOICES], ['explorer', ['1']]];
    case 'surface': return [['kind', SURFACE_CHOICES]];
    case 'kraken': return [['moment', KRAKEN_MOMENTS], ['at', KRAKEN_PLACES]];
    case 'pacer': return [['moment', PACER_MOMENTS], ['side', PACER_SIDES], ['biome', [...ASHORE_BIOMES]], ['seed', ['4401', '1121', '77', '31337']]];
    case 'avalanche': return [['at', AVALANCHE_PLACES], ['level', AVALANCHE_LEVELS], ['after', ['1']], ...dress];
    case 'yeti': return [['at', YETI_PLACES]];
    case 'dive': return [['kind', DIVE_KINDS], ['at', DIVE_PLACES], ['band', DIVE_BANDS], ['tier', ['1', '2', '3']], ['ship', TIERS], ['low', ['1']], ['who', ['0']], ['tall', ['1']], ['turn', ['0', '90', '180', '270']]];
    case 'fireworks': return [['kind', FIREWORK_KINDS], ['color', Object.keys(COLORS)], ['age', ['0.1', '0.4', '1.5', '2.5', 'loop']], ['seed', ['1', '2', '3']], ['low', ['1']], ['ship', ['0']]];
    default: return [];
  }
}
