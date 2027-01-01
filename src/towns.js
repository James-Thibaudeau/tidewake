// Walking a port's town (Phase 22, docs/shipped-plans.md, "Phase 22: A walk round the harbour"): the game's
// side, game.towns.
//   stepAshore()    the port screen's "Step ashore": the screen closes and you stand on the pier beside your
//                   ship (ashore.js runs the walk, on ashore/town.js's level, with town: true)
//   harborTalk(I)   what the harbor is saying at port I: the board's notes (ui/port.js writes them, the townsfolk say them)
//   rematch(id)     a rematch taken from the board while you walk: aboard first, then the race
//   openPlace(P)    a place's pane: the port screen's own, over the town, which stands still while it is open
//                   (held); its "Back to the town" closes it (game.setSail does, while you walk)
//   going aboard    walking to your ship ("Go aboard") or the pause menu's "Return to ship" is ashore.leave(),
//                   which for a town opens the port screen again, as if you had just docked
//   relay(change)   something built in the town changes while you walk it: under a dark screen it is laid again, you where you stood
//   show(look)      the camera lifted over the roofs for a moment, to look at something (what was built)
//   lend(I)         what the sea has built (every island in range, Port Haven's town, pier and slipway among
//                   them, and your ship) lent to the town's scene while you walk, and given back after: the
//                   town is the one you sailed up to, and nothing is built a second time
//   update(dt)      while you walk: your ship riding the swell at the pier, the town's lamps, clock and boats
// While you walk you are still in port (game.inPort): what you buy is banked, the save is a port's, and a
// reload puts you at the pier docked. WALKABLE says which towns can be walked: all nine at home (Saltmarsh's until the mountain
// wakes: then its island is no port), and all three in the far sea (Rowanmouth, Warmwell and Lionhead). The town is always one of the sea the boat is in (game.seaWorld), and nothing
// here goes by a port's bare number: a far port's is some home port's too (its record: town-record.js townKey; Sable: sableIn).
// New Saltmarsh, the refugees' camp (`I.camp`), is no Phase 14 town and in no list of them, but is walked by the same rules, at
// whichever of its looks it has got to (Phase 26.3, its people 26.4). CAMP_BUTTON takes it off the port screen.
import * as THREE from 'three';
import { townSpec } from './town-styles.js';
import { buildTownWalk } from './ashore/town.js';
import { hasTop, topOf, topWaits } from './town-tops.js';
import { townKey } from './town-record.js';
import { PEOPLE } from './town-people.js';
import { headingOf } from './util.js';

/** The towns that can be walked so far, by name. */
export const WALKABLE = new Set(['Port Haven', 'Saltmarsh Harbor', 'Lanternfall', 'Northwatch', 'Driftwood Landing', 'Coralgate', 'Brightwater', 'Windrest', 'Frostharbor', 'Rowanmouth', 'Warmwell', 'Lionhead']);

/** Does the port screen show "Step ashore" at New Saltmarsh? (On since its people came: Phase 26.4. tidewake.debug.town('New Saltmarsh') doesn't ask.) */
export const CAMP_BUTTON = true;

/** How the camera shows you something over the roofs: how far over your feet and behind you it is (m), and for how long (s). */
const SHOW = { up: 8, back: 3, hold: 4.5 };

export class Towns {
  constructor(game) {
    this.game = game;
    this.visit = null;   // (while the town is laid again under you: who has spoken so far, town-people-play.js)
    this.shown = 0;      // s the camera still looks over the roofs at something (show)
  }

  /** Can island I's town be walked: a port of the sea the boat is in, with a town that is ready for it, or the camp? */
  canWalk(I) {
    const g = this.game;
    return !!I && !!I.port && (!!I.camp || (WALKABLE.has(I.name) && !!townSpec(I.name))) && g.seaWorld.ports.includes(I);
  }

  /** Does the port screen offer "Step ashore" at port I (ui/port.js)? */
  offers(I) { return this.canWalk(I) && (!I.camp || CAMP_BUTTON); }

  /** Are you walking a town (from the level being laid until you are back aboard)? */
  get walking() { return !!this.game.ashore?.level?.port; }

  /** Is a place's pane open over the town? Then the town stands still. */
  get held() { return this.walking && !this.game.ui.el.portScreen?.classList.contains('hidden'); }

  /** The port screen's "Step ashore". */
  async stepAshore() {
    const g = this.game, I = g.dockedIsland;
    if (g.mode !== 'docked' || !this.canWalk(I)) return;
    g.ui.closePort();
    await this.enter(I);
  }

  /** Onto I's level: on the pier, or `at` ({ x, y, z, yaw }) a spot in the town. */
  enter(I, at = null) {
    const g = this.game;
    if (!g.streamer.built.has(I)) g.streamer.buildAll(g.boat.pos.x, g.boat.pos.z);
    return g.ashore.enter(I, { town: true, at, build: (J) => {
      const lent = this.lend(J), waits = topWaits(J.name, lent.layout?.stage) && !hasTop(g.state, townKey(J));
      return buildTownWalk(J, { lent, parcel: waits ? topOf(J.name).wrap : null, low: g.streamer.quality === 'low' });
    } });
  }

  /**
   * Something built in the town changes while you walk it (a share of the house on the far harbour's hill: far-port.js).
   * What the sea has built is lent to the walk, so it can't be built again under your feet: the picture goes dark, all of
   * it is given back, `change()` is made, and the town is laid as it is now with you where you stood, and shows you `look`
   * (as show()). It is the same visit: nobody starts again on what they have said.
   */
  async relay(change, look = null) {
    const g = this.game, A = g.ashore, I = A.island;
    if (!this.walking || !A.active) return change();
    const p = A.ctl.pos, at = { x: p.x, y: p.y, z: p.z, yaw: A.ctl.yaw, look }, K = A.town.people;
    this.visit = { spoke: K.spoke, heard: K.heard };
    await A.leave({ again: true });
    change();
    await this.enter(I, at);
    this.visit = null;
  }

  /**
   * While the picture is dark: turn you to `look` ({ x, y, z }, the level's space) and lift the camera over the roofs to look at
   * it too, for `hold` s or until you walk off; then it comes back down behind you. show(null) brings it down now.
   */
  show(look, hold = SHOW.hold) {
    const A = this.game.ashore, p = A.ctl?.pos;
    if (!p) return;
    this.shown = 0;
    if (!look) { A.cam.sit(null); return; }
    const yaw = headingOf(look.x - p.x, look.z - p.z), s = Math.sin(yaw), c = Math.cos(yaw), y = p.y + SHOW.up, far = Math.hypot(look.x - p.x, look.z - p.z) + SHOW.back;
    A.ctl.yaw = yaw;
    A.cam.snap(A.ctl, yaw);
    A.cam.sit({ x: p.x - s * SHOW.back, y, z: p.z - c * SHOW.back, yaw, pitch: Math.atan2(y - look.y, far) });
    A.cam.seenK = 1;
    this.shown = hold;
  }

  /** Is Sable in port I today, the Redwing tied up there (moored now, if she wasn't yet)? At home by their own rules, at a far port by its. */
  sableIn(I) {
    const g = this.game;
    return g.far?.out ? g.far.sable.inPort(I) : !!g.rival?.moorFriend(I);
  }

  /** Place P's pane, over the town. */
  openPlace(P) {
    const g = this.game;
    if (!this.walking || this.held) return;
    g.ui.setPrompt(null);
    g.ashore.town.people.opened(P.id);
    g.audio.play('click');
    g.ui.openPort(g.ashore.island, P.tab);
  }

  /**
   * What the harbor is saying at port I, as its Quest Board has it: [{ eyebrow, title, text, button? }]: its mountain
   * (eruption.js), the Yeti at Frostharbor (yeti.js), and where the crimson sails were last seen (rival.js). A far
   * port has talk of its own (far-port.js).
   */
  harborTalk(I) {
    const g = this.game;
    if (I && g.far?.port.here === I) return g.far.port.talk();
    return I ? [g.eruption?.portNote(I), g.yeti?.portNote(I), g.rival?.portNotes(I).rumour].filter(Boolean) : [];
  }

  /** A rematch with Sable, taken from the board over the town: back aboard, and then out to race. */
  async rematch(id) {
    const g = this.game;
    if (!this.walking || !g.ashore.active) return;
    g.ui.closePort();
    await g.ashore.leave();
    g.rival?.rematch(id);
  }

  /** "Back to the town": the pane closes and the town goes on; the places' badges as they are now. */
  closePane() {
    this.game.ui.closePort();
    this.game.ashore.town.refresh();
  }

  /** After the Tailor's wardrobe (creator.js shows its own scene, then puts you back at the helm, at sea's keys): on foot again. */
  resume() {
    const g = this.game, A = g.ashore;
    if (!this.walking || !A.active) return;
    g.setView({ scene: A.scene, camera: g.camera });
    g.input.setScheme('land');
    g.boat.explorer.setPose('ground');
  }

  /**
   * Lend island I's level what the sea has built: a group holding the sea's islands and your ship, set so
   * that I's middle is the level's, and the shallows' map lined up the same way; and I's town as the sea drew it
   * (`town`, with what it was built from; a camp: sea-camp.js's) and its `layout`. giveBack() puts it all back.
   */
  lend(I) {
    const g = this.game, holder = new THREE.Group(), lent = [];
    holder.name = 'lent from the sea';
    holder.position.set(-I.x, 0, -I.z);
    const lend = (o) => { if (o?.parent) { lent.push([o, o.parent]); holder.add(o); } };
    for (const rec of g.streamer.built.values()) lend(rec.group);
    lend(g.boat.group);
    g.boat.moor(true); // (drawn in fewer pieces while you look at her from the pier: boat/moored.js)
    // (the Redwing, when she lies at the pier: her captain is ashore, so not at her helm: town-people.js. Where nobody is, they stay aboard)
    const wing = this.sableIn(I) ? g.rival.redwing : null, off = !!wing && !!PEOPLE[I.name];
    if (wing) lend(wing.group);
    if (off) wing.setCharacterVisible(false);
    wing?.moor(true);
    const at = g.ocean.uniforms.uShoreAt.value, was = at.clone();
    at.set(was.x + I.x, was.y + I.z);
    const T = g.streamer.anims.find((A) => A.owner === I && A.town);
    return { holder, town: T?.town, layout: T?.layout, giveBack: () => { g.boat.moor(false); wing?.moor(false); if (off) wing.setCharacterVisible(true); for (const [o, parent] of lent) parent.add(o); at.copy(was); } };
  }

  /** Each frame you walk (not while a pane is open): your ship at the pier and the life of the islands. */
  update(dt) {
    if (!this.walking) return;
    const g = this.game, A = g.ashore, w = g.weather, b = g.boat, p = A.ctl?.pos, I = A.island;
    // (the ship rides the swell as she does docked; the explorer is ashore, so her helm's pose is not theirs)
    const ex = b.explorer;
    b.explorer = HELD;
    try { b.animate(dt, g.elapsed, { angle: w.windAngle, strength: w.windStrength }, g.state.health / b.maxHealth, g.env.night, g.upv); } finally { b.explorer = ex; }
    g.rival?.ride(dt, g.elapsed, { angle: w.windAngle, strength: w.windStrength });
    g.streamer.animate(g.elapsed, g.env.night, b.pos, g.isleEnv());
    if (p) g.streamer.lod(I.x + p.x, I.z + p.z);
    if (this.shown > 0 && ((this.shown -= dt) <= 0 || Math.hypot(A.ctl.vel.x, A.ctl.vel.z) > 0.5)) this.show(null);
  }
}

// what the boat's animate() poses at the helm while the explorer is ashore: nobody
const HELD = { update() {} };
