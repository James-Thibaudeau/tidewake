// Going ashore: drop anchor beside an island and explore it on foot as a
// separate 3D level. This module owns the whole visit: entering and leaving
// (with a fade), the island scene (which borrows the sea's sky, sun, clouds,
// ocean and weather so time of day and weather carry over), the explorer on
// foot, pickups, lantern checkpoints, splash respawns and per-island saves.
//
// state.ashore[islandId] = { visited, coins: [id], caches: [id], chest: bool, lv }
// (lv: the version of the island's level the record was made on; plans.js)
// A far island's record is under `far:<id>` (far-rules.js recordKey: ids are each sea's own), and
// so are its flowers'. Out there (game.far.out) the land is the far sea's, no quest, story or race
// is on offer ashore, an island is called what you named it (far.called), and the first time you
// stand on an unnamed one's beach the naming card comes up (far.landed).
// A level may carry story spots (level.spots, with `looks`: places that show a
// line), a chest with a cosmetic of its own (chest.cosmetic), a place whose
// news is worth telling (level.report: reports.js) and life of its own
// (level.update): see wreck.js, grove.js, temple.js, cinderhorn.js, frostspire.js, ridge.js, tumbledown.js, saltmarsh.js, yeti.js.
// Quest items (retrieve quests, an anchor refit's fitting) wait at the level's
// vault, or at the place of its own a quest names (`q.spot`, one of the level's
// `questSpots`: Old Saltmarsh's); their state lives in the quest, not here. Which islands the anchor
// will hold at, and from how far out, is refits.js. Steam vents, crumbling
// basalt and gusts of wind (level.vents, level.crumbles, level.gusts) are run
// by hazards.js; a level with `lava` has lava for water; ice slides because
// its surface is tagged 'ice' (controller.js); an ice slide (level.slide) is
// ridden down by slide.js; ladders (level.ladders) are climbed by ladders.js
// and drawn by ladder-art.js; a waterfall (level.swims) is swum up by swim.js; boulders (level.boulders) are pushed by boulders.js
// and drawn by boulder-art.js; vines (level.vines) are swung on by vines.js and
// drawn by vine-art.js; a boulder run (level.run) is run by run-play.js by the
// rules in run.js, and drawn by run-art.js. The anchor dragging in a storm is anchor-drag.js.
// The Yeti's fight (level.fight: yeti.js) runs before the controller.
// A level's flower for the pressed-flower book (level.flower) is picked by flower-play.js.
// His last cairn (level.hisCairn, on one far island) is cairn-play.js.
// A port's town (level.port: town.js, from the port screen by towns.js with `town: true`) is walked
// from the pier beside your ship: its places open the port screen's panes (town-play.js), it keeps no
// island record, and leaving it is going aboard, back to the port screen, docked.
// A dive (level.dive: dive.js) is walked under water with DIVE's
// numbers in place of ASHORE's; its air, bells and hose are dive-play.js. The "island" it is handed
// (dive.js) brings its record with it (`record`: state.dive.sites, never state.ashore), its two chests
// are each kept there under their own `mark`, and what is said back on deck is dive.js's.
// A generated island's crabs and gulls (level.critters) are critters.js: they
// bump you back and no more. Dust at the feet, the landing squash and a buzz
// on a phone are feel.js.
import * as THREE from 'three';
import { toonMaterial, glowBoost } from '../toon.js';
import { ASHORE, ASHORE_BIOMES, SECRET_ISLANDS, DIVE } from '../config.js';
import { nearShore } from '../island-forms.js';
import { propMesh, part, merge, propMaterial, thinOutline } from '../props.js';
import { STYLES, owns } from '../cosmetics.js';
import { siteBeam, MAP_FRAGMENT } from '../quests.js';
import { LINES } from '../story-text.js';
import { TOWN_TEXT } from '../town-text.js';
import { DOWN } from '../dive-text.js';
import { NAMES } from '../eruption-text.js';
import { recordKey } from '../far-rules.js';
import { generateLevel } from './levelgen.js';
import { levelVersion, meetLevel } from './plans.js';
import { buildWreckLevel } from './wreck.js';
import { buildGroveLevel } from './grove.js';
import { buildArchwayLevel } from './archway.js';
import { buildTempleLevel } from './temple.js';
import { buildCinderhornLevel } from './cinderhorn.js';
import { buildFrostspireLevel } from './frostspire.js';
import { buildRidgeLevel } from './ridge.js';
import { buildTumbledownLevel } from './tumbledown.js';
import { buildYetiLevel } from './yeti.js';
import { buildSaltmarshLevel } from './saltmarsh.js';
import { shoalOf } from './shapes.js';
import { setSeaOrigin } from '../waves.js';
import { buildRowboat } from './rowboat.js';
import { clamp, damp } from '../util.js';
import { CharacterController } from './controller.js';
import { FollowCamera } from './camera.js';
import { GroundShadow } from './ground-shadow.js';
import { Feel } from './feel.js';
import { LandRace } from './pacer.js';
import { hangLantern, lightLantern } from './hand-lantern.js';
import { Hazards } from './hazards.js';
import { Critters } from './critters.js';
import { AnchorDrag } from './anchor-drag.js';
import { Sliding } from './slide.js';
import { Ladders } from './ladders.js';
import { buildLadders } from './ladder-art.js';
import { Swims } from './swim.js';
import { Boulders } from './boulders.js';
import { buildBoulders } from './boulder-art.js';
import { Vines } from './vines.js';
import { buildVines } from './vine-art.js';
import { Running } from './run-play.js';
import { YetiPlay } from './yeti-play.js';
import { sledding } from '../explorer-run.js';
import { Picking } from './flower-play.js';
import { Diving } from './dive-play.js';
import { TownPlay } from './town-play.js';
import { CairnPlay } from './cairn-play.js';

// Hand-built levels for landmark islands, by island.landmark; the rest are generated.
const LANDMARK_LEVELS = { grove: buildGroveLevel, arch: buildArchwayLevel, ruins: buildTempleLevel, volcano: buildCinderhornLevel, frost: buildFrostspireLevel };
// A level nothing points to, picked by the island's name: the island has no landmark, so its music, its place
// on the chart and how hard it counts as stay an ordinary island's (the ridge walk: ridge.js).
// (Tumbledown Key is picked the same way, though it is no secret: tumbledown.js. So is Old Saltmarsh, the name
// Saltmarsh's island takes once its mountain has woken: saltmarsh.js. Its level is its own, whatever plans.js
// would lay out on a round volcanic island.)
const SECRET_LEVELS = { [SECRET_ISLANDS.ridge]: buildRidgeLevel, [SECRET_ISLANDS.tumbledown]: buildTumbledownLevel, [SECRET_ISLANDS.yeti]: buildYetiLevel, [NAMES.old]: buildSaltmarshLevel };

// ------------------------------------------------------------- pickup art
let coinGeo = null, pileGeo = null, postGeo = null, bundleGeo = null, scrollGeo = null, fittingGeo = null;
const coinMat = toonMaterial({ color: '#ffd54a', emissive: '#6a4a00', emissiveIntensity: 0.35 });
const glowOff = new THREE.MeshBasicMaterial({ color: '#6b5a3a' });
const glowOn = new THREE.MeshBasicMaterial({ color: '#ffe8a0' });
function pickupGeometry() {
  if (coinGeo) return;
  coinGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.07, 14).rotateX(Math.PI / 2);
  const P = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.3, r = i < 5 ? 0.32 : 0.16;
    P.push(part(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 10), i % 2 ? '#ffd54a' : '#f0b43c', { x: Math.cos(a) * r, y: 0.04 + Math.floor(i / 3) * 0.07, z: Math.sin(a) * r, rx: (i % 3) * 0.2 }));
  }
  P.push(part(new THREE.SphereGeometry(0.42, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#e8b33a', { y: 0, sy: 0.55 }));
  pileGeo = merge(P);
  // quest items: a cloth bundle tied with twine, and a rolled chart with a ribbon
  bundleGeo = merge([
    part(new THREE.BoxGeometry(0.62, 0.42, 0.5), '#cdb68a', { y: 0.21 }),
    part(new THREE.BoxGeometry(0.66, 0.06, 0.08), '#7a5426', { y: 0.3 }),
    part(new THREE.BoxGeometry(0.08, 0.46, 0.54), '#7a5426', { y: 0.21 }),
    part(new THREE.SphereGeometry(0.08, 8, 6), '#7a5426', { y: 0.44 }),
    part(new THREE.ConeGeometry(0.1, 0.2, 5), '#b9a072', { y: 0.5, x: 0.07, rz: -0.7 }),
    part(new THREE.ConeGeometry(0.1, 0.2, 5), '#b9a072', { y: 0.5, x: -0.07, rz: 0.7 }),
  ]);
  scrollGeo = merge([
    part(new THREE.CylinderGeometry(0.12, 0.12, 0.7, 12), '#efe3c4', { rz: Math.PI / 2, y: 0.14 }),
    part(new THREE.CylinderGeometry(0.135, 0.135, 0.05, 12), '#d9c8a0', { rz: Math.PI / 2, y: 0.14, x: 0.34 }),
    part(new THREE.CylinderGeometry(0.135, 0.135, 0.05, 12), '#d9c8a0', { rz: Math.PI / 2, y: 0.14, x: -0.34 }),
    part(new THREE.TorusGeometry(0.135, 0.03, 6, 14), '#c8322b', { ry: Math.PI / 2, y: 0.14 }),
    part(new THREE.BoxGeometry(0.05, 0.16, 0.03), '#c8322b', { y: -0.01, z: 0.05, rx: 0.3 }),
  ]);
  // an anchor refit's fitting: an old iron mooring ring and bar on a sailcloth wrap
  fittingGeo = merge([
    part(new THREE.CylinderGeometry(0.34, 0.38, 0.08, 10), '#cdb68a', { y: 0.04 }),
    part(new THREE.TorusGeometry(0.2, 0.05, 6, 14), '#4b535d', { y: 0.32, rx: 0.25 }),
    part(new THREE.CylinderGeometry(0.05, 0.05, 0.62, 6), '#5b6570', { y: 0.1, rz: Math.PI / 2, ry: 0.5 }),
    part(new THREE.BoxGeometry(0.16, 0.1, 0.16), '#3c434c', { y: 0.12 }),
  ]);
  postGeo = merge([
    part(new THREE.CylinderGeometry(0.08, 0.1, 2.0, 6), '#5b3c22', { y: 1.0 }),
    part(new THREE.BoxGeometry(0.5, 0.06, 0.08), '#5b3c22', { y: 1.95, x: 0.2 }),
    part(new THREE.BoxGeometry(0.26, 0.06, 0.26), '#3b2614', { y: 1.62, x: 0.42 }),
    part(new THREE.ConeGeometry(0.2, 0.16, 4), '#3b2614', { y: 2.0, x: 0.42, ry: Math.PI / 4 }),
  ]);
}

export class Ashore {
  constructor(game) {
    this.game = game;
    this.scene = new THREE.Scene();
    this.active = false;
    this.island = null;
    this._v = new THREE.Vector3();
    this.drag = new AnchorDrag(this);
    this.sliding = new Sliding(this);
    this.running = new Running(this);
    this.yeti = new YetiPlay(this);
    this.picking = new Picking(this);
    this.diving = new Diving(this);
    this.town = new TownPlay(this);
    this.cairn = new CairnPlay(this);
  }

  // ----------------------------------------------------------- at sea
  /** Islands that have a level to explore on foot: not ports, reefs or the wreck, in a biome with levels. */
  canLand(I) { return !I.isReef && !I.port && !I.wreck && ASHORE_BIOMES.has(I.biome); } // (Old Saltmarsh is volcanic: the tempered chain, refits.js)
  /** ...and that grandfather's anchor, as refitted so far, will hold at. */
  canLandNow(I) { return this.canLand(I) && !!this.game.refits?.holds(I); }

  /** Is the boat in the far sea (far.js)? Its islands' records and names are its own. */
  get far() { return !!this.game.far?.out; }
  /** Where island I's record is kept in state.ashore (and its flower in the book): `far:<id>` out there. */
  keyOf(I) { return recordKey(this.far ? 'far' : 'home', I); }
  /** What island I is called: its name, or out there the one you gave it ("Unnamed island" until then). */
  nameOf(I) { return this.far ? this.game.far.label(I) : I.name; }
  /** The same in a sentence, after ` on` or ` from`: nothing for a far island with no name yet. */
  at(word, I) { return this.far && !this.game.far.called(I) ? '' : ` ${word} ${this.nameOf(I)}`; }

  /** The island the boat could land on from here (in the sea it is in), or null. */
  landingIsland(x, z) {
    const range = this.game.refits.landRange;
    for (const I of this.game.seaWorld.near(x, z)) {
      if (I.isReef || I.port) continue;
      if (nearShore(I, x, z, range)) return I;
    }
    return null;
  }

  /** The sailing prompt near a coast: land, or a hint about what's missing. */
  interaction(boat) {
    const I = this.landingIsland(boat.pos.x, boat.pos.z);
    if (!I) return null;
    const story = this.game.story, slow = Math.abs(boat.speed) < this.game.refits.landSpeed;
    // hints only when you've slowed by the shore, so passing islands stays quiet
    if (!story?.canGoAshore) return slow ? { prompt: "You'll need an anchor to go ashore" } : null;
    const no = this.game.refits.cantLand(I);
    if (no) return slow ? { prompt: no } : null;
    if (!slow) return { prompt: 'Slow down to drop anchor' };
    // the rival captain may be waiting here for a race on foot (never out there)
    const sable = this.far ? null : this.game.rival?.landEncounter(I);
    return { prompt: sable ? `Drop anchor & go ashore: Sable is waiting on ${I.name}` : `Drop anchor & go ashore${this.at('on', I)}`, action: () => this.enter(I) };
  }

  /** Climb aboard grandfather's wreck (no anchor needed: you tie up alongside). */
  enterWreck() {
    const W = this.game.world.wreck;
    return W ? this.enter(W) : Promise.resolve();
  }

  /** The island's saved record, made or brought to the level it has now (plans.js: a new level keeps visited and the chest). */
  progress(I) {
    if (I.record) return I.record; // (a dive site's: dive.js)
    if (I.port) return { visited: true, coins: [], caches: [], chest: false }; // (a port's town keeps none: towns.js)
    const A = this.game.state.ashore || (this.game.state.ashore = {});
    const k = this.keyOf(I);
    return (A[k] = meetLevel(A[k], I.ashen ? 0 : levelVersion(I))); // (Old Saltmarsh's level is no plan's)
  }

  // ------------------------------------------------------------- arrive
  /**
   * opts.build: a level builder to use in place of the island's own (the test level: debug.js).
   * opts.town: a port's town, stepped into from the port screen, docked (towns.js): no anchor, no rowboat.
   * opts.at: where in it to start ({ x, y, z, yaw, look }) in place of its spawn, and what to be shown (a town laid again while you walk it: towns.js relay).
   */
  async enter(I, opts = {}) {
    const g = this.game, town = !!opts.town;
    if (this.active || g.mode !== (town ? 'docked' : 'sailing')) return;
    if (!town) {
      g.boat.speed = 0; g.boat.sailLevel = 0;
      g.saveVoyage(); // the voyage remembers the anchored boat (saved while still 'sailing')
    }
    g.mode = 'landing';
    g.ui.setPrompt(null);
    if (!town) { g.syncAnchor(); g.audio.play('dock'); }
    await g.ui.fade(1, town ? 0.45 : 0.6);

    this.island = I;
    // the rowboat is drawn up on the beach facing the anchored ship
    const landingAngle = Math.atan2(g.boat.pos.z - I.z, g.boat.pos.x - I.x);
    const build = opts.build || (I.wreck ? buildWreckLevel : LANDMARK_LEVELS[I.landmark] || SECRET_LEVELS[I.name] || generateLevel);
    this.level = build(I, { quality: g.settings.quality, landingAngle });
    this.syncStory();
    this.hintsShown = new Set();
    const calm = this.level.calm;
    g.ocean.setCalm(calm);
    // the sea's shallows: a ring round this island (the world's shore map is in sea space)
    g.ocean.setShoal(shoalOf(this.level));
    setSeaOrigin(I.x, I.z); // …and its waves are those of where the island lies (sea-zones.js)
    this.scene.add(this.level.group);
    // the rowboat, afloat whenever the sea comes up the beach far enough to come aboard
    this.rowboat = this.level.rowboat ? buildRowboat(this.level.rowboat, calm) : null;
    if (this.rowboat) this.scene.add(this.rowboat.group);
    this.buildPickups();
    this.borrowSky(true);

    const L = this.level, ex = g.boat.explorer;
    this.scene.add(ex.root);
    ex.setPose('ground');
    ex.root.position.set(L.spawn.x, L.spawn.y, L.spawn.z);
    ex.root.rotation.set(0, L.spawn.yaw, 0);
    // (under water the on-foot numbers are DIVE's: dive-play.js)
    const N = L.dive ? DIVE : ASHORE;
    this.ctl = new CharacterController(L, N);
    this.ctl.teleport(L.spawn.x, L.spawn.y, L.spawn.z, L.spawn.yaw);
    this.hazards = new Hazards(L, N);
    this.critters = L.critters ? new Critters(L, N) : null;
    this.ladders = new Ladders(L, N);
    this.ladderArt = L.ladders?.length ? buildLadders(L.ladders) : null;
    if (this.ladderArt) this.scene.add(this.ladderArt.group);
    this.swims = new Swims(L, N);
    this.boulders = new Boulders(L, N);
    this.boulderArt = this.boulders.list.length ? buildBoulders(this.boulders) : null;
    if (this.boulderArt) this.scene.add(this.boulderArt.group);
    this.vines = new Vines(L, N);
    this.vineArt = L.vines?.length ? buildVines(L.vines) : null;
    if (this.vineArt) this.scene.add(this.vineArt.group);
    this.hissT = 0; this.grindT = 0;
    this.running.enter(L);
    this.yeti.enter(L);
    this.picking.enter(L, I);
    this.cairn.enter(L);
    this.diving.enter(L, I);
    this.town.enter(L);
    this.cam = new FollowCamera(g.camera, L);
    g.weather.roof = L.roof || null; // (no rain in a cave)
    this.cam.snap(this.ctl, L.spawn.yaw);
    this.shadow = new GroundShadow();
    this.scene.add(this.shadow.mesh);
    this.feel = new Feel();
    this.scene.add(this.feel.mesh);
    this.checkpoint = { x: L.spawn.x, y: L.spawn.y, z: L.spawn.z, yaw: L.spawn.yaw };
    this.checkpointId = null;
    this.reported = false;
    // a land race, if the rival is waiting on this island (never aboard the wreck)
    // (nor where there is a boulder to push, a ladder, a vine or a waterfall: Sable can't; nor where there is one to outrun)
    const enc = !I.wreck && !this.far && L.layout && !L.boulders?.length && !L.ladders?.length && !L.vines?.length && !L.swims?.length && !L.run ? g.rival?.landEncounter(I) : null;
    this.race = enc ? new LandRace(this, L, enc) : null;
    this.trip = 0;
    this.coinRun = 0; this.coinAt = null;
    this.prompt = null;
    this.splashT = 0;
    this.lastGroundY = L.spawn.y;

    if (opts.at) { const S = opts.at; this.ctl.teleport(S.x, S.y + 0.05, S.z, S.yaw); this.cam.snap(this.ctl, S.yaw); this.lastGroundY = S.y; if (S.look) g.towns.show(S.look); }

    this.addHandLantern(ex);
    const P = this.progress(I);
    const first = !P.visited;
    P.visited = true;
    g.input.setScheme('land');
    g.setView({ scene: this.scene, camera: g.camera });
    g.mode = 'ashore';
    g.syncAnchor();
    document.body.classList.add('ashore');
    this.active = true;
    // (a town has no coins to count, and stepping into one is no landing: towns.js)
    g.ui.setAshore(L.port ? null : this.nameOf(I), 0, this.remaining());
    g.saveVoyage();
    if (!L.port) g.events.emit('ashore:enter', I);
    // let a frame render before fading in so the camera is placed
    this.update(0.016, { jump: 0, action: 0 });
    await g.ui.fade(0, 0.6);
    const flags = g.state.story.flags;
    if (I.wreck) {
      // the wreck is the walking tutorial; returning visitors don't need it again
      if (!flags.wreckWalked) g.ui.toast(g.ui.touch ? "Drag the stick to walk. Climb aboard and find grandfather's cabin at the stern!" : "WASD or the arrow keys to walk, Shift to run. Climb aboard and find grandfather's cabin at the stern!", 'info');
    } else if (first && !flags.ashoreTutorial && !L.dive) {
      flags.ashoreTutorial = true;
      g.ui.toast(g.ui.touch ? 'Drag the stick to walk, tap ▲ to jump. Find your way to the top!' : 'WASD to walk, Shift to run, Space to jump. Find your way to the top!', 'info');
    }
    // out there, the first time you stand on an unnamed island's beach: the naming card (far.js)
    if (this.far) this.offerName(I);
  }

  /** The naming card for far island I, from its beach (far.landed); the HUD takes the name given. */
  async offerName(I) {
    const name = await this.game.far.landed(I);
    if (name && this.active && this.island === I) this.game.ui.setAshore(name, this.trip, this.remaining());
  }

  // ---------------------------------------------------------------- leave
  /** `again`: a town about to be laid again and stepped back into (towns.js relay): docked, behind the dark screen, and nothing opened. */
  async leave({ again = false } = {}) {
    const g = this.game;
    if (!this.active) return;
    const town = !!this.level.port, dive = !!this.level.dive, hauled = !!this.diving.haul;
    this.active = false;
    this.prompt = null;
    g.ui.setPrompt(null);
    this.drag.stop();
    this.sliding.stop();
    this.running.leave();
    this.yeti.leave();
    this.picking.leave();
    this.cairn.leave();
    this.diving.leave();
    this.town.leave();
    if (!town) g.events.emit('ashore:leave', this.island);
    await g.ui.fade(1, town ? 0.4 : 0.5);
    this.borrowSky(false);
    g.ocean.setCalm(null);
    g.ocean.setShoal(null);
    setSeaOrigin(0, 0);
    const ex = g.boat.explorer;
    this.removeHandLantern(ex);
    g.boat.group.add(ex.root);
    ex.setPose('helm');
    this.clearPickups();
    this.race?.dispose(); // leaving mid-race just cancels it
    this.race = null;
    this.scene.remove(this.level.group);
    this.level.dispose();
    if (this.rowboat) { this.scene.remove(this.rowboat.group); this.rowboat.dispose(); this.rowboat = null; }
    this.shadow.dispose();
    this.feel.dispose();
    this.ladderArt?.dispose();
    this.ladderArt = null; this.ladders = null; this.swims = null;
    this.boulderArt?.dispose();
    this.boulderArt = null; this.boulders = null;
    this.vineArt?.dispose();
    this.vineArt = null; this.vines = null;
    this.game.weather.roof = null;
    this.level = null; this.ctl = null; this.cam = null; this.shadow = null; this.feel = null; this.hazards = null; this.critters = null;
    document.body.classList.remove('ashore');
    g.ui.setAshore(null);
    g.input.setScheme('sea');
    g.setView(null);
    if (town && again) { g.mode = 'docked'; return; }
    if (town) return this.aboard();
    g.mode = 'sailing';
    g.applyUpgrades(); // explorer back at the helm, anchor stowed
    g.dockCooldown = 3;
    g.cam.yaw = g.boat.heading; g.cam.lastLook = -10;
    g.saveVoyage();
    if (dive) g.dive.surfaced(this.trip, hauled);
    else if (this.trip > 0) g.ui.toast(`${this.trip} gold aboard${this.at('from', this.island)}. Bank it at a port!`, 'gold');
    await g.ui.fade(0, 0.6);
  }

  /** Back aboard from a town, at the pier: the port screen again, as if you had just docked (nothing banked twice). */
  async aboard() {
    const g = this.game, I = this.island;
    g.mode = 'docked';
    g.applyUpgrades(); // explorer back at the helm
    g.cam.yaw = g.boat.heading; g.cam.lastLook = -10;
    g.savePortState();
    g.ui.openPort(I);
    await g.ui.fade(0, 0.45);
  }

  /** Move the sky, sun, clouds, ocean and weather into (or back out of) the island scene. */
  borrowSky(on) {
    const g = this.game, to = on ? this.scene : g.scene, under = this.level?.dive;
    // (under water only the light comes down: the sky, the sea's top and the rain stay up there, and the water is the level's fog)
    const objs = (under ? [g.env.sun, g.env.sun.target, g.env.hemi] : [g.env.sky, g.env.sun, g.env.sun.target, g.env.hemi, g.env.clouds, g.ocean.mesh,
      g.weather.rain, g.weather.streaks, g.weather.bolt]).filter(Boolean);
    for (const o of objs) to.add(o);
    this.scene.fog = under ? under.fog : g.scene.fog;
    this.scene.background = under ? under.background : null;
  }

  // -------------------------------------------------------------- pickups
  buildPickups() {
    pickupGeometry();
    const g = this.game, L = this.level, P = this.progress(this.island);
    this.coins = L.coins.filter((c) => !P.coins.includes(c.id)).map((c) => ({ ...c, taken: false }));
    this.coinMesh = new THREE.InstancedMesh(coinGeo, coinMat, Math.max(1, this.coins.length));
    this.coinMesh.count = this.coins.length;
    this.coinMesh.frustumCulled = false;
    this.scene.add(this.coinMesh);
    this.caches = L.caches.filter((c) => !P.caches.includes(c.id)).map((c) => {
      const m = new THREE.Group();
      m.add(new THREE.Mesh(pileGeo, propMaterial), new THREE.Mesh(pileGeo, thinOutline));
      m.position.set(c.x, c.y, c.z);
      this.scene.add(m);
      return { ...c, mesh: m };
    });
    // a chest with its own cosmetic stays until you have that piece (it was an ordinary chest once)
    this.chests = L.chests.filter((c) => !P[c.mark || 'chest'] || (c.cosmetic && !g.state.wardrobe.includes(c.cosmetic))).map((c) => {
      const m = propMesh('chest');
      m.position.set(c.x, c.y, c.z); m.rotation.y = c.yaw || 0; m.scale.setScalar(0.55);
      this.scene.add(m);
      return { ...c, mesh: m };
    });
    this.lanterns = L.checkpoints.map((c) => {
      const m = new THREE.Group();
      // a lantern the level draws itself (post: false) only needs its flame, at c.lamp
      if (c.post !== false) m.add(new THREE.Mesh(postGeo, propMaterial), new THREE.Mesh(postGeo, thinOutline));
      const at = c.lamp || { x: 0.42, y: 1.78, z: 0 };
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), glowOff);
      glow.position.set(at.x, at.y, at.z);
      m.add(glow);
      m.position.set(c.x, c.y, c.z);
      this.scene.add(m);
      // (lamp: where its light shines from, when it has one of the shared lights: updateLights)
      return { ...c, mesh: m, glow, lamp: { x: c.x + at.x, y: c.y + at.y - 0.08, z: c.z + at.z }, lit: false };
    });
    // The posts share a few lights, made once and kept between islands. Every light is
    // paid for by each pixel of the island whether it reaches it or not, and a scene with
    // a different number of lights has all its shaders built again, so there is never
    // one a post.
    this.postLights ||= Array.from({ length: g.settings.quality === 'low' ? 2 : 3 }, () => {
      const light = new THREE.PointLight(0xffc878, 0, 16, 1.4);
      this.scene.add(light);
      return light;
    });
    // quest items wait at the vault, under a column of light you can see from below
    const V = L.vault, quests = this.game.quests;
    // (no quest sends you to the far sea: its islands' ids are its own)
    this.questItems = (V && quests && !this.far ? quests.itemsOn(this.island.id) : []).map((q, i) => {
      const geo = q.art === 'fitting' ? fittingGeo : q.item === MAP_FRAGMENT ? scrollGeo : bundleGeo;
      const m = new THREE.Group();
      const item = new THREE.Group();
      item.add(new THREE.Mesh(geo, propMaterial), new THREE.Mesh(geo, thinOutline));
      item.scale.setScalar(1.25);
      const beam = siteBeam();
      beam.scale.set(0.3, 0.3, 0.3);
      beam.userData.shared = true; // the beam's geometry belongs to the salvage sites
      m.add(item, beam);
      // (at the vault, side by side; or at the place of its own the quest names, if this level has it)
      const own = q.spot ? L.questSpots?.[q.spot] : null, at = own || V;
      const x = own ? at.x : V.x + i * 1.1, z = at.z;
      m.position.set(x, at.y, z);
      this.scene.add(m);
      return { q, x, y: at.y, z, mesh: m, item };
    });
    this.owned = [this.coinMesh, ...this.caches.map((c) => c.mesh), ...this.chests.map((c) => c.mesh), ...this.lanterns.map((c) => c.mesh),
      ...this.questItems.map((c) => c.mesh)];
  }

  clearPickups() {
    for (const m of this.owned || []) {
      this.scene.remove(m);
      const shared = [coinGeo, pileGeo, postGeo, bundleGeo, scrollGeo];
      m.traverse((o) => { if (o.geometry && !shared.includes(o.geometry) && !o.isInstancedMesh && !o.userData.shared) o.geometry.dispose(); });
    }
    this.coinMesh?.dispose();
    this.owned = [];
  }

  remaining() {
    return { none: !!this.level?.bare, coins: (this.coins || []).filter((c) => !c.taken).length + this.running.unpaid(), hid: this.running.owed() > this.running.unpaid(), chest: (this.chests || []).some((c) => !c.opened), flower: this.picking.left };
  }

  /**
   * Where the player is on the island, as the music's director reads it
   * (cueFor in music-cues.js): the island's biome and landmark, aboard the
   * wreck or not, how far up the level they are (0 the beach, 1 the summit)
   * and whether they are in Archway Isle's storm cave.
   */
  musicPlace() {
    const I = this.island, L = this.level, p = this.ctl?.pos;
    if (!I || !L || !p) return { biome: I?.biome || null, landmark: I?.landmark || null, cue: L?.cue || null, wreck: !!I?.wreck, climb: 0, cave: false, run: null, yeti: null, dive: null };
    const top = L.summit?.y || 0, C = L.cave; // { x, z, r }: only Archway Isle has one
    return {
      biome: I.biome || null, landmark: I.landmark || null, wreck: !!I.wreck,
      cue: L.cue || null, // (a level with a cue of its own: Tumbledown Key)
      climb: top > 0 ? clamp(p.y / top, 0, 1) : 0,
      cave: !!C && Math.hypot(p.x - C.x, p.z - C.z) < C.r,
      run: this.running.musicMoment(), // (a boulder on your heels: run-play.js)
      yeti: this.yeti.musicMoment(), // (the Yeti, angry and tangled: yeti-play.js)
      dive: this.diving.musicMoment(), // (under water, and how deep: dive-play.js)
    };
  }

  // --------------------------------------------------------------- update
  update(dt, acts) {
    const g = this.game, ctl = this.ctl, L = this.level;
    if (!ctl) return;
    const t = g.elapsed;
    // stick / WASD relative to the camera: up = away from the camera
    const mv = g.input.move;
    const hold = !!this.race?.hold || this.picking.busy || this.cairn.busy || this.town.busy; // a race's countdown: stay on the start line (and kneeling by a flower, lifting the cairn's stone, and sitting on a town's bench)
    this.town.bench.update(dt, acts, mv);
    const wish = hold ? { x: 0, z: 0 } : this.cam.toWorld(mv.x, mv.y);
    // (on an ice slide the slide carries you, and the controller rests: slide.js)
    // (and hauled up out of air the hose carries you: dive-play.js)
    const riding = this.sliding.update(dt) || this.diving.hauling(dt, ctl);
    const wasGrounded = ctl.grounded;
    // (stickX, stickY: the stick as it is held. On a ladder up is up, whichever way the camera looks)
    const input = { wishX: wish.x, wishZ: wish.z, stickX: hold ? 0 : mv.x, stickY: hold ? 0 : mv.y, run: g.input.run, jumpPressed: !hold && acts.jump > 0, jumpHeld: !hold && g.input.jumpHeld, touch: g.input.touch };
    // (under water: the dial, a bell, and holding jump to sink slowly)
    if (!riding) this.diving.update(dt, ctl, input);
    // (on a boulder run the run carries you, and the controller rests: run.js, run-play.js)
    const chase = riding ? null : this.running.update(dt, t, ctl, { stickX: input.stickX, stickY: input.stickY, jumpPressed: input.jumpPressed, duck: !hold && g.input.duck, touch: input.touch });
    if (riding) this.running.aside(dt, t, ctl);
    // (a boulder you lean into rolls ahead of you, and the stick is held to its groove: boulders.js)
    const rolls = this.boulders.update(dt, ctl, input, !riding && !chase);
    // (on the Yeti's plateau the fight comes first: kneeling at a knot holds you still; yeti.js, yeti-rules.js)
    const held = L.fight && !riding && !chase ? L.fight.update(dt, ctl, { ...rolls.input, action: !hold && !!acts.action }) : rolls.input;
    // (on a ladder the ladder holds you, and the controller rests: ladders.js)
    // (on a vine the vine holds you, the same way: vines.js)
    const swings = riding || chase ? null : this.vines.update(dt, ctl, held);
    const rungs = riding || swings || chase ? null : this.ladders.update(dt, ctl, held);
    // (and swimming up a waterfall the water does: swim.js)
    const crawl = riding || swings || chase || rungs ? null : this.swims.update(dt, ctl, held);
    const ev = riding ? {} : chase || swings || rungs || crawl || ctl.update(dt, held) || {};
    this.boulderSounds(dt, rolls);
    if (!riding && !rungs && !swings && !chase && !crawl) this.sliding.watch();
    if (swings) {
      // a rustle as you catch it, a creak at each end of the swing, a whoosh through the bottom; and where you hang is the ground you left
      this.lastGroundY = ctl.pos.y;
      if (swings.took) g.audio.play('vineCatch');
      // (a vine too far from its far side for a plain swing says how to get more out of it, once a visit)
      if (swings.took && ctl.vine?.v.pump && this.vineHint !== this.level) { this.vineHint = this.level; g.ui.toast(LINES.vinePump, 'info'); }
      if (swings.creak) g.audio.play('vineCreak');
      if (swings.whoosh) g.audio.play('vineWhoosh', { volume: Math.min(1, swings.whoosh / 8) });
    }
    if (rungs) {
      // a creak or a clink as each hand goes up, a hiss all the way down; and the rung you are on is the ground you left
      this.lastGroundY = ctl.pos.y;
      if (rungs.took || rungs.rung) g.audio.play('rung', { kind: rungs.kind, volume: rungs.took ? 0.7 : 1 });
      if (rungs.sliding && (this.hissT -= dt) <= 0) { this.hissT = 0.16; g.audio.play('ladderSlide'); }
      if (!rungs.sliding) this.hissT = 0;
    }

    if (crawl) {
      // in with a splash, a stroke at a time, a rush of water as a surge goes over you; and what you are swimming in is the ground you left
      this.lastGroundY = ctl.pos.y;
      const flags = g.state.story.flags;
      if (crawl.took) { g.audio.play('swimIn'); if (!flags.swimTip) { flags.swimTip = true; g.ui.toast(LINES.swim, 'info'); } }
      if (crawl.stroke) g.audio.play('swimStroke');
      if (crawl.leapt) g.audio.play('swimLeap');
      if (crawl.surged) g.audio.play('swimSurge');
      if (crawl.out) g.audio.play('swimIn', { volume: 0.6 });
    }

    // (under water the hose holds you first)
    this.diving.tether(dt, t, ctl);
    // keep within the island
    const r = Math.hypot(ctl.pos.x, ctl.pos.z), R = L.bounds.r;
    if (r > R) { ctl.pos.x *= R / r; ctl.pos.z *= R / r; }

    // jump and land; the ground's surface (ctl.groundTag) picks the footfall
    if (ev.jumped) g.audio.play('jump');
    // (dust, the landing squash and a phone's buzz)
    this.feel.update(dt, { ev, ctl, explorer: g.boat.explorer, wasGrounded, wish, riding, groundY: this.lastGroundY, touch: g.ui.touch });
    if (ev.landed > 2) g.audio.play('land', { surface: ctl.groundTag, volume: Math.min(1, (ev.landed - 2) / 18) });
    // steam vents and crumbling basalt
    const hz = this.hazards.update(dt, ctl);
    if (hz.launched) g.audio.play('vent');
    if (hz.cracked) g.audio.play('crumble', { volume: 0.45 });
    if (hz.fell) g.audio.play('crumble', { volume: 1, fall: true });
    // a gust nearby begins to stir: you hear it coming, louder the nearer it is
    if (hz.gust && hz.gust.far < 18) g.audio.play('gust', { volume: Math.min(1, 1.2 - hz.gust.far / 18) });
    // the first time: what ice does, and what the pennant is for
    const tips = g.state.story.flags;
    if (ctl.onIce && !tips.iceTip) { tips.iceTip = true; g.ui.toast(LINES.ice, 'info'); }
    if (hz.gust && hz.gust.far < 14 && !tips.gustTip && !riding) { tips.gustTip = true; g.ui.toast(L.dive ? DOWN.current : LINES.gust, 'info'); }
    // crabs and gulls: a bump back, and the first time, what to do about them (not while a race is run)
    const cr = this.critters?.update(dt, ctl, { night: g.env.night, quiet: riding || !!ctl.ladder || !!ctl.swim || !!ctl.vine || !!ctl.run || this.race?.state === 'countdown' || this.race?.state === 'racing' });
    if (cr?.bumped) { g.audio.play('pinch'); if (!tips.crabTip) { tips.crabTip = true; g.ui.toast(LINES.crab, 'info'); } }
    if (cr?.cry) { g.audio.play('gull'); if (!tips.gullTip) { tips.gullTip = true; g.ui.toast(LINES.gull, 'info'); } }
    if (cr?.swooped) g.audio.play('swoop');
    if ((ev.splashed || hz.burned) && this.splashT <= 0) this.splash(false, hz.burned);
    else if (ev.landed && this.splashT <= 0 && this.fellFromLantern(this.lastGroundY - ctl.pos.y)) this.splash(true);
    if (ctl.grounded) this.lastGroundY = ctl.pos.y;
    this.splashT -= dt;

    // the explorer follows the controller, drawn between its last two steps
    const ex = g.boat.explorer, at = ctl.drawn();
    ex.root.position.set(at.x, at.y, at.z);
    const lastYaw = this.lastYaw ?? ctl.yaw;
    ex.root.rotation.y = at.yaw;
    this.shadow.update(L, at, ASHORE.radius);
    const turn = dt > 0 ? Math.atan2(Math.sin(ctl.yaw - lastYaw), Math.cos(ctl.yaw - lastYaw)) / dt : 0;
    this.lastYaw = ctl.yaw;
    const hs = Math.hypot(ctl.vel.x, ctl.vel.z);
    // (in a gust the scarf and hair fly with it, whichever way you face)
    const blown = hz.wind ? { windStrength: 0.9 * hz.wind.k + 0.3, windRel: Math.atan2(hz.wind.dx, hz.wind.dz) } : { windStrength: g.weather.windStrength * 0.6, windRel: Math.PI };
    // (on a ladder a gust leans you to one side, and you hold on)
    const sway = ctl.ladder && hz.wind ? 0.07 * hz.wind.k * Math.sign(hz.wind.dz * Math.sin(ctl.yaw) - hz.wind.dx * Math.cos(ctl.yaw)) : 0;
    // (sliding ahead of an avalanche you sit: no stride, and no footfalls)
    const sled = sledding(ctl.run);
    ex.update(dt, t, { footSpeed: riding || sled ? 0 : hs, grounded: ctl.grounded, vy: riding ? -2.5 : ctl.vel.y, turn: riding ? 0 : turn, ...blown, ladder: ctl.ladder, swim: ctl.swim, sway, push: ctl.push || this.cairn.pose, vine: ctl.vine, run: ctl.run, shake: this.running.shake, pick: this.picking.pose, sit: this.town.bench.pose, yeti: L.fight?.pose || null, dive: this.diving.pose });
    // sliding: lying back against the ice, feet first (and on a boulder run: back in a slide, forward in a stumble)
    const lean = this.sliding.lean || this.running.lean, back = Math.abs(lean) > 1e-3;
    ex.root.rotation.order = back ? 'YXZ' : 'XYZ';
    if (back) { ex.root.rotation.x = lean; ex.root.rotation.z = 0; }
    // a footfall each time a foot comes down: twice a stride (explorer.js, gait)
    const foot = Math.floor(ex.gait * 2);
    if (foot !== this.lastFoot && ctl.grounded && hs > 0.8 && !ev.landed && !sled) g.audio.play('step', { surface: ctl.groundTag, volume: 0.75 + 0.45 * Math.min(1, hs / ASHORE.run) });
    this.lastFoot = foot;
    this.race?.update(dt, t, acts);
    this.rowboat?.update();
    this.ladderArt?.update(dt, t, ctl.ladder?.l);
    this.boulderArt?.update(dt);
    this.vineArt?.update(dt, t, this.vines, ctl.vine);
    L.update?.(dt, t, { pos: ctl.pos, eye: g.camera.position, night: g.env.night, play: (name, opts) => g.audio.play(name, opts), hazards: this.hazards, critters: this.critters, life: this.diving.life, swims: this.swims, swim: ctl.swim, chase: this.running.run?.state || null, sun: g.env.lightDir, weather: g.weather.p });
    this.yeti.update(dt); // (the Yeti's fight and his freeing: what happened this frame, said and played: yeti-play.js)
    if (this.active && !L.port && !L.dive) this.drag.update(dt); // (tied up at a pier, she drags no anchor; nor over a dive, which costs no hull)
    this.picking.update(dt, t, g.env.night);
    this.cairn.update(dt);
    this.town.update(dt, ctl.pos);

    this.cam.update(dt, ctl, g.input.consumeLook(), hs > 0.3);
    this.updateLights(dt, t);
    this.updatePickups(dt, t);
    this.updateHints();
    // no prompts once you've set off back to the ship: during the fade it
    // would show "Row back to your ship" again, and nothing at sea clears it
    if (this.active) this.updatePrompt(acts);
  }

  /** One-time tips by place (the wreck teaches walking and jumping this way). */
  updateHints() {
    const L = this.level, g = this.game, p = this.ctl.pos, flags = g.state.story.flags;
    if (!L.hints || flags.wreckWalked) return; // reaching the cabin finishes the tutorial walk
    for (const h of L.hints) {
      if (this.hintsShown.has(h.id) || Math.hypot(h.x - p.x, h.z - p.z) > h.r) continue;
      if ((h.yMin != null && p.y < h.yMin) || (h.yMax != null && p.y > h.yMax)) continue;
      this.hintsShown.add(h.id);
      g.ui.toast(g.ui.touch ? h.touch : h.text, 'info');
      if (h.id === 'cabin') { flags.wreckWalked = true; g.saveVoyage(); }
    }
  }

  /** Show what's still waiting: his journal (aboard the wreck, or where the level keeps one) and the wreck's chest. */
  syncStory() {
    const st = this.game.story, id = this.level?.spots?.journal?.id;
    const journal = !st ? false : id ? st.waiting(id) : !st.has('I');
    this.level?.syncStory?.({ journal, chestOpen: st ? st.chapter >= 9 : false });
  }

  /** The note at grandfather's camp, which sends you on: on his tent in the Elder Grove, unless the level words its own. */
  readNote() {
    const n = this.level.spots.note;
    return this.game.ui.showFound({ eyebrow: "Grandfather's camp", title: n.title || 'A note on the tent pole',
      items: [{ icon: 'scroll', name: n.line || LINES.groveNote, text: n.text || LINES.groveNoteText }], main: 'Onward' });
  }

  // --------------------------------------------------------------- lights
  addHandLantern(ex) {
    this.hand = hangLantern(ex);
  }

  removeHandLantern(ex) {
    if (!this.hand) return;
    this.hand.group.removeFromParent();
    this.hand = null;
  }

  /** Lanterns fade in at dusk: the one you carry (in a cave by day too), and the posts along the route. */
  updateLights(dt, t) {
    const night = this.game.env.night;
    const flick = 1 + Math.sin(t * 9) * 0.04 + Math.sin(t * 23) * 0.03;
    const at = this.ctl.pos, under = this.level.roof?.(at.x, at.y + 1, at.z) ? 0.5 : 0;
    this.gloom = under || this.gloom > 0.01 ? damp(this.gloom || 0, under, 3, dt) : 0;
    if (this.hand) lightLantern(this.hand, Math.max(night, this.gloom), t, Math.hypot(this.ctl.vel.x, this.ctl.vel.z));
    // follows the bloom boost, which the Effects switch changes at runtime
    if (this.glowBoost !== glowBoost.value) {
      this.glowBoost = glowBoost.value;
      glowOn.color.set('#ffe8a0').multiplyScalar(glowBoost.value);
    }
    const p = this.ctl.pos, posts = this.lanterns || [], pool = this.postLights || [];
    for (const c of posts) {
      // (grandfather's storm lantern burns after dark whether you've lit it or not)
      c.bright = c.lit || (c.burns && night > 0.3);
      // (a beacon burns by day too: a lantern in the cloud, there to be seen from the last one)
      c.glow.material = c.lit || c.beacon || night > 0.3 ? glowOn : glowOff;
      c.glow.scale.setScalar(c.bright ? 1 : 0.7);
      c.far = Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z);
    }
    // every post glows a little at night to show the way, and lit ones shine properly: the
    // nearest posts have the lights, and one dims before its light is wanted somewhere nearer
    const near = night > 0.02 ? [...posts].sort((a, b) => a.far - b.far) : [];
    const edge = near.length > pool.length ? near[pool.length].far : Infinity;
    pool.forEach((light, i) => {
      const c = near[i];
      if (c) light.position.set(c.lamp.x, c.lamp.y, c.lamp.z);
      light.intensity = c ? night * (c.bright ? 16 : 4) * flick * Math.min(1, (edge - c.far) / 6) : 0;
    });
  }

  updatePickups(dt, t) {
    const g = this.game, p = this.ctl.pos, P = this.progress(this.island);
    let changed = false;
    // coins spin and bob; walk through them to collect
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    let n = 0;
    for (const c of this.coins) {
      if (c.taken) continue;
      if (Math.abs(c.x - p.x) < 0.75 && Math.abs(c.z - p.z) < 0.75 && c.y + 0.6 > p.y - 0.2 && c.y < p.y + ASHORE.height) {
        c.taken = true; P.coins.push(c.id); changed = true;
        g.state.cargo += c.value; this.trip += c.value;
        // the chime climbs while you keep picking them up
        this.coinRun = t - (this.coinAt ?? -9) < 1.6 ? this.coinRun + 1 : 0;
        this.coinAt = t;
        g.audio.play('chime', { n: this.coinRun });
        continue;
      }
      q.setFromAxisAngle(up, t * 2.4 + c.x);
      v.set(c.x, c.y + 0.55 + Math.sin(t * 2 + c.z) * 0.08, c.z);
      m.compose(v, q, s);
      this.coinMesh.setMatrixAt(n++, m);
    }
    this.coinMesh.count = n;
    this.coinMesh.instanceMatrix.needsUpdate = true;
    // gold caches
    for (const c of this.caches) {
      if (c.taken || Math.hypot(c.x - p.x, c.z - p.z) > 1.1 || Math.abs(c.y - p.y) > 1.5) continue;
      c.taken = true; c.mesh.visible = false; P.caches.push(c.id); changed = true;
      g.state.cargo += c.value; this.trip += c.value;
      g.audio.play('treasure');
      g.ui.banner(`+${c.value} gold`, 'Gold cache!');
    }
    // quest items: bob and turn; walk into one to take it aboard
    for (const c of this.questItems) {
      if (c.taken) continue;
      c.item.position.y = 0.35 + Math.sin(t * 2) * 0.1;
      c.item.rotation.y = t * 0.8;
      if (Math.hypot(c.x - p.x, c.z - p.z) > 1.1 || Math.abs(c.y - p.y) > 1.6) continue;
      c.taken = true; c.mesh.visible = false; changed = true;
      g.quests.pickUp(c.q);
    }
    // lantern checkpoints light as you pass
    for (const c of this.lanterns) {
      if (Math.hypot(c.x - p.x, c.z - p.z) > 2 || Math.abs(c.y - p.y) > 2) continue;
      // touching a lantern again makes it the one you return to
      if (c.lit) { if (this.checkpointId !== c.id) { this.checkpointId = c.id; this.checkpoint = { x: c.x, y: c.y + 0.1, z: c.z, yaw: this.ctl.yaw }; } continue; }
      c.lit = true; c.glow.material = glowOn;
      this.checkpointId = c.id;
      this.checkpoint = { x: c.x, y: c.y + 0.1, z: c.z, yaw: this.ctl.yaw };
      g.audio.play('click');
      g.ui.toast('Lantern lit: you\'ll return here if you fall in', 'info');
    }
    // the end of a walk worth telling about (the ridge walk's Pico Ruivo): news for somebody ashore, once a visit
    const R = this.level.report;
    if (R && !this.reported && Math.hypot(R.x - p.x, R.z - p.z) < R.r && Math.abs(R.y - p.y) < 1.5) { this.reported = true; g.reports?.walked(R.kind, this.island); }
    if (changed) {
      g.ui.setAshore(this.nameOf(this.island), this.trip, this.remaining());
      this.saveT = 0.4; // batch saves
    }
    if (this.saveT > 0 && (this.saveT -= dt) <= 0) g.saveVoyage();
  }

  /** What the boulders did this frame (boulders.js), heard and seen: a grind, a thud, a splash or a hiss. */
  boulderSounds(dt, ev) {
    const g = this.game;
    const moving = ev.pushing || ev.slid > 0;
    if (moving && (this.grindT -= dt) <= 0) {
      const st = ev.pushing || this.boulders.list.find((k) => k.moved > 0);
      this.grindT = 0.2;
      g.audio.play('boulderRoll', { kind: st?.b.kind, volume: ev.pushing ? 1 : 0.8 });
      if (st && !st.falling) this.feel.kick(st.x - st.dx * st.b.r * 0.8, st.b.y, st.z - st.dz * st.b.r * 0.8, st.b.kind === 'ice' ? 'snow' : 'stone', { n: 2, power: 0.2, dir: { x: -st.dx, z: -st.dz } });
    }
    if (!moving) this.grindT = 0;
    const sunk = ev.sunk, seated = ev.seated || ev.stopped;
    if (sunk) {
      const lava = sunk.b.kind === 'basalt';
      g.audio.play(lava ? 'boulderHiss' : 'boulderSplash');
      this.feel.kick(sunk.x, sunk.y + sunk.b.top - 0.3, sunk.z, lava ? 'stone' : 'water', { n: 12, power: 1 });
    } else if (seated) {
      g.audio.play('boulderSeat');
      this.feel.kick(seated.x, seated.b.y, seated.z, seated.b.kind === 'ice' ? 'snow' : 'stone', { n: 7, power: 0.5 });
    }
  }

  updatePrompt(acts) {
    const g = this.game, p = this.ctl.pos, L = this.level;
    if (this.sliding.active || this.ctl.ladder || this.ctl.swim || this.ctl.vine || this.running.active || this.picking.busy || this.cairn.busy || this.town.busy) { if (this.prompt) { this.prompt = null; g.ui.setPrompt(null); } return; }
    let prompt = null, action = null;
    if (Math.hypot(L.exit.x - p.x, L.exit.z - p.z) < L.exit.r && !this.diving.haul) { prompt = L.exit.prompt || 'Row back to your ship'; action = () => this.leave(); }
    const near = (s) => s && Math.hypot(s.x - p.x, s.z - p.z) < s.r && Math.abs(s.y - p.y) < 1.2;
    const st = g.story;
    // a lit lantern high up a climb: the quick way back down
    const fb = L.fallBack;
    const high = (c) => (fb.from ? fb.from.includes(c.id) : c.y - fb.down.y > fb.below);
    if (fb?.down && this.splashT <= 0 && this.lanterns.some((c) => c.lit && high(c) && Math.hypot(c.x - p.x, c.z - p.z) < 2 && Math.abs(c.y - p.y) < 1.2)) {
      prompt = fb.label || 'Climb down to the roots'; action = () => this.climbDown();
    }
    // the top of an ice slide
    if (near(L.slide?.mouth)) { prompt = L.slide.prompt || 'Slide down the ice'; action = () => this.sliding.begin(0); }
    // the head of a ladder: the way down it (walking to the edge never takes hold)
    const head = this.ladders.headAt(this.ctl);
    if (head) { prompt = 'Climb down'; action = () => this.ladders.mount(this.ctl, head); }
    // the idol on its plinth, at the head of a boulder run
    const idol = this.running.prompt(this.ctl);
    if (idol) { prompt = idol.prompt; action = idol.action; }
    if (L.spots && st) {
      if (near(L.spots.table)) {
        if (!st.has('I')) { prompt = 'Search the chart table'; action = () => { st.findJournal('I'); this.syncStory(); }; }
        else { prompt = "Read grandfather's first journal"; action = () => g.ui.openJournal('story', 'I'); }
      } else if (near(L.spots.chest)) {
        if (st.chapter === 8) { prompt = 'Open the chest under the bunk'; action = () => { st.openChest(); this.syncStory(); }; }
        else if (st.chapter < 8) prompt = 'An old sea chest, locked tight';
        else prompt = 'The chest is empty now';
      } else if (near(L.spots.journal)) {
        // a journal kept in the level: take it when the story has reached it. The
        // wording is the grove's carving unless the level gives its own
        const J = L.spots.journal, id = J.id;
        if (st.waiting(id)) { prompt = J.take || 'Take the journal from the crack'; action = () => { st.findJournal(id); this.syncStory(); }; }
        else if (st.has(id)) { prompt = J.read || "Read grandfather's journal by his carving"; action = () => g.ui.openJournal('story', id); }
        else { prompt = J.look || 'Look at the carving'; action = () => g.ui.toast(J.lookText || LINES.carving, 'info'); }
      } else if (near(L.spots.note)) { prompt = L.spots.note.prompt || 'Read the note on the tent'; action = () => this.readNote(); }
      else {
        // things to look at (the temple's carved fish, his camp stool): a line, nothing more
        const look = L.spots.looks?.find(near);
        if (look) {
          prompt = look.prompt; action = () => g.ui.toast(look.line, 'info');
          // (`once`: its line shows itself the first time you come by, as a welcome sign's should)
          if (look.once && !this.hintsShown.has(look.id)) { this.hintsShown.add(look.id); g.ui.toast(look.line, 'info'); }
        }
      }
    }
    for (const c of this.chests) {
      if (c.opened || Math.hypot(c.x - p.x, c.z - p.z) > 1.8 || Math.abs(c.y - p.y) > 1.5) continue;
      prompt = 'Open the chest'; action = () => this.openChest(c);
    }
    // a knot on the Yeti's plateau (yeti.js): pressing kneels, and the fight does the rest
    const kp = L.fight?.prompt(this.ctl);
    if (kp) { prompt = kp.prompt; action = kp.action; }
    // a place in a town: its pane (town-play.js)
    const tp = this.town.prompt(p);
    if (tp) { prompt = tp.prompt; action = tp.action; }
    // the flower for the book (flower-play.js)
    const fl = this.picking.prompt(p);
    if (fl) { prompt = fl.prompt; action = fl.action; }
    // his last cairn (cairn-play.js)
    const cp = this.cairn.prompt(p);
    if (cp) { prompt = cp.prompt; action = cp.action; }
    // the rival's challenge comes first; nothing else during a countdown
    const rp = this.race?.prompt();
    if (rp) { prompt = rp.prompt; action = rp.action; }
    else if (this.race?.hold) { prompt = null; action = null; }
    if (prompt !== this.prompt) { this.prompt = prompt; g.ui.setPrompt(prompt); }
    if (acts.action && action) { this.prompt = null; g.ui.setPrompt(null); action(); }
  }

  /** One per island: a tailor piece you don't own yet, or gold if you have them all. (A dive site has two: the one at its way's end is always gold.) */
  async openChest(c) {
    const g = this.game, P = this.progress(this.island);
    c.opened = true; P[c.mark || 'chest'] = true;
    c.mesh.rotation.x = -0.15;
    g.audio.play('fanfare');
    if (!this.level.dive) g.events.emit('chest', this.island); // (honours.js notes an island's opened after dark)
    const pool = STYLES.filter((s) => s.source === 'tailor' && !owns(g.state.wardrobe, s.slot, s.style));
    const own = STYLES.find((s) => s.id === c.cosmetic && !g.state.wardrobe.includes(s.id));
    let item;
    if (own) {
      // this chest's own piece, found nowhere else
      g.unlockCosmetic(own.id, 'chest');
      item = { icon: 'needle', name: own.name, text: c.text || LINES.flowerCrown };
    } else if (c.gold) {
      g.state.cargo += c.gold; this.trip += c.gold;
      item = { icon: 'coin', name: `${c.gold} gold`, text: DOWN.chest };
    } else if (pool.length) {
      const s = pool[(this.island.seed >>> 0) % pool.length];
      g.unlockCosmetic(s.id, 'chest');
      item = { icon: 'needle', name: s.name, text: 'Added to your wardrobe. Try it on at any port\'s Tailor.' };
    } else {
      g.state.cargo += 100; this.trip += 100;
      item = { icon: 'coin', name: '100 gold', text: 'You own every piece the tailors sell, so the chest held gold instead.' };
    }
    g.saveVoyage();
    g.ui.setAshore(this.nameOf(this.island), this.trip, this.remaining());
    await g.ui.showFound({ eyebrow: this.nameOf(this.island), title: 'A hidden chest!', items: [item], main: 'Onward' });
    this.chests = this.chests.filter((x) => x !== c);
  }

  /**
   * On levels that ask for it (level.fallBack): did a fall of `drop` metres
   * leave you far below the last lantern you touched? Then it costs one
   * stretch of the climb, not all of it. Landing in a safe circle doesn't count.
   */
  fellFromLantern(drop) {
    const fb = this.level.fallBack, p = this.ctl.pos;
    if (!fb || !(drop > fb.drop) || this.checkpoint.y - p.y <= fb.below) return false;
    return !fb.safe?.some((s) => Math.hypot(s.x - p.x, s.z - p.z) < s.r);
  }

  /** From a lantern up the tree, straight back to the foot of the climb (level.fallBack.down). */
  async climbDown() {
    const g = this.game, d = this.level.fallBack.down;
    this.splashT = 2;
    await g.ui.fade(1, 0.35);
    this.sliding.stop();
    this.ctl?.teleport(d.x, d.y, d.z, d.yaw);
    this.cam?.snap(this.ctl, d.yaw);
    // the ground is where you'd return to now, so the next drop isn't a "fall"
    this.checkpoint = { x: d.x, y: d.y, z: d.z, yaw: d.yaw };
    this.checkpointId = null;
    this.lastGroundY = d.y;
    await g.ui.fade(0, 0.4);
  }

  /**
   * Back to the last lantern: after falling in the water (or the lava: a level
   * whose water is lava, or `burned`, a pool of it up a mountain), or
   * (fell = true) a long fall from the climb.
   */
  async splash(fell = false, burned = false) {
    const g = this.game, lava = !fell && (this.level.lava || burned);
    // (a level whose "water" is cloud says so: level.lost, the line for walking too far down into it)
    const lost = !fell && !lava && this.level.lost;
    this.splashT = 2;
    if (lava) g.audio.play('sizzle');
    else if (!fell && !lost) g.audio.play('slam', { volume: 0.4 });
    await g.ui.fade(1, 0.35);
    const c = this.checkpoint;
    this.hazards?.reset(); // what crumbled is back
    this.sliding.stop();
    this.ctl?.teleport(c.x, c.y, c.z, c.yaw);
    this.cam?.snap(this.ctl, c.yaw);
    this.lastGroundY = c.y;
    if (fell) g.ui.toast('A long way down! Back at your last lantern.', 'info');
    else if (lava) g.ui.toast(LINES.lava, 'info');
    else if (lost) g.ui.toast(lost, 'info');
    else if (this.level.port) g.ui.toast(TOWN_TEXT.splash, 'info');
    await g.ui.fade(0, 0.4);
  }
}
