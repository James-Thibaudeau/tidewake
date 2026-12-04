// Launching grandfather's ship (Phase 10.4), the game's side. With her last
// stage paid for (restore.js), the next dock at Port Haven plays the launch:
// Grandma breaks a bottle on her bow, she slides down the ways stern first
// (sea-slipway.js `slide`), and the town sets off a grand finale of its own
// (fireworks.js, free). Then you sail her once round the point at sunset with
// Grandma aboard, past the rock where she lay, and home. After that she is
// yours: Port Haven's shipwright switches between your own ship and his.
//
// She is a hull style (boat/his-ship.js), so she takes your upgrades as they
// are: nothing here changes a stat. Each ship keeps its own paint
// (paint-yard.js). The save's record is restore-rules.js: stage 7 is launched,
// `sail` how far the sail with Grandma has got, `ship` which ship you sail.
// The words are restore-text.js (LAUNCH).
import * as THREE from 'three';
import { Explorer } from './explorer.js';
import { LAST_STAGE, LAUNCHED, SAIL, SHIP, LAUNCH_RULES, canSwitch } from './restore-rules.js';
import { LAUNCH } from './restore-text.js';
import { GRANDMA_PROFILE } from './home-text.js';
import { smoothstep, headingOf, lerp } from './util.js';

const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));

export class Launch {
  constructor(game) {
    this.game = game;
    this.scene = null;     // the launch under way: { t, phase, S (the slipway), I, cam, look }
    this.waits = [];       // waits on the game's own clock (so a stepped game plays the scene too)
    this.ex = null;        // Grandma aboard (explorer.js), made the first time she's needed
    game.events.on('dock', (I) => this.onDock(I));
  }

  get world() { return this.game.world; }
  get R() { return this.game.restore.R; }
  get launched() { return this.R.stage >= LAUNCHED; }
  /** Is the launch scene playing? (The sea camera is ours, and the port sheet stays shut.) */
  get playing() { return !!this.scene; }
  /** Is Grandma aboard? From the launch until the sail round the point is done. */
  get aboard() { return this.launched && this.R.sail < SAIL.done; }
  get captain() { return (this.game.state.profile?.name || 'Captain').replace(/[<>&]/g, ''); }

  /** Wait `s` seconds of the game's clock. */
  wait(s) { return new Promise((resolve) => this.waits.push({ t: s, resolve })); }

  // -------------------------------------------------------------- the dock
  async onDock(port) {
    await null;   // after the story's own dock pop-ups have started
    const g = this.game, R = this.R;
    if (port !== this.world.home || g.mode !== 'docked' || this.scene) return;
    if (R.stage === LAST_STAGE) return this.play();
    if (this.launched && R.sail === SAIL.back) return this.homecoming();
  }

  /** The slipway at Port Haven, as built (sea-slipway.js), or null while the island isn't. */
  slipway() { return this.game.streamer.anims.find((A) => A.slipway && A.owner === this.world.home)?.slipway || null; }

  // -------------------------------------------------------------- the launch
  /** The launch scene, start to finish. Leaves you at the helm of his ship, Grandma aboard, at Port Haven's dock. */
  async play() {
    const g = this.game, R = this.R, ui = g.ui, I = this.world.home, T = LAUNCH_RULES;
    if (this.scene || R.stage !== LAST_STAGE) return false;
    await g.restore.afterDialogs();
    if (g.mode !== 'docked' || g.dockedIsland !== I || this.scene) return false;
    const S = this.slipway();
    ui.closePort();
    this.scene = { t: 0, phase: 'gather', S, I, d: 0 };
    this._pos = null;
    g.state.dayT = T.sunset - T.early;   // late in the afternoon, so the sail after it is at sunset
    this.pose();
    await ui.showStoryCards([LAUNCH.cards.gather]);
    // the bottle, and away she goes
    g.audio.play('crash');
    await this.wait(T.bottle);
    this.scene.phase = 'slide'; this.scene.t = 0;
    g.audio.play('slide');
    await this.wait(T.slide);
    g.audio.play('splash');
    ui.banner(LAUNCH.afloat, LAUNCH.afloatSub);
    g.audio.play('fanfare');
    // the town's own fireworks, over the harbor behind her
    this.scene.phase = 'sky'; this.scene.t = 0;
    g.fireworks?.finale({ free: true, from: this.skyFrom() });
    await this.wait(T.sky);
    await ui.showStoryCards([LAUNCH.cards.aboard]);
    await ui.fade(1, 0.8);
    this.finish();
    await ui.fade(0, 1.0);
    return true;
  }

  /** She is launched: the ways are empty, his ship is the one at the dock, Grandma is aboard, and it is sunset. */
  finish() {
    const g = this.game, R = this.R, s = g.state, I = this.world.home;
    this.scene?.S?.slide(0);
    this.scene = null;
    g.home.posed = null;
    R.stage = LAUNCHED;
    R.sail = SAIL.out;
    this.setShip('his');
    s.dayT = LAUNCH_RULES.sunset;
    g.weather.set('clear', true);
    g.quests.pin('restore');
    g.quests.version++;
    g.placeAtDock(I);
    g.savePortState();
    g.events.emit('restore', LAUNCHED);
    if (g.mode === 'docked') g.setSail();
    g.ui.toast(LAUNCH.sailToast, 'info');
  }

  /** Grandma at the top of the ways, by the bow, for the bottle (home.js stands her there). */
  pose() {
    const g = this.game, S = this.scene.S, I = this.scene.I;
    if (!S) return;
    const P = S.frame.ship(SHIP.r + 1.6, 0, SHIP.half + SHIP.bow - 1.5), B = S.frame.ship(0, 0, SHIP.half + SHIP.bow);
    const x = I.x + P.x, z = I.z + P.z;
    g.home.posed = { x, y: this.world.heightAt(x, z), z, face: headingOf(I.x + B.x - x, I.z + B.z - z) };
  }

  /** Where the town's fireworks go up from: the top of the beach behind her bow, spread across the view. */
  skyFrom() {
    const S = this.scene.S, I = this.scene.I;
    if (!S) return { x: I.x, z: I.z, heading: 0 };
    const P = S.frame.ship(0, 0, SHIP.half + 34);
    return { x: I.x + P.x, z: I.z + P.z, y: Math.max(2, this.world.heightAt(I.x + P.x, I.z + P.z) + 1), heading: S.frame.yaw + Math.PI };
  }

  // -------------------------------------------------------------- each frame
  update(dt, time) {
    for (let i = this.waits.length - 1; i >= 0; i--) {
      const w = this.waits[i];
      if ((w.t -= dt) <= 0) { this.waits.splice(i, 1); w.resolve(); }
    }
    const sc = this.scene, T = LAUNCH_RULES;
    if (sc) {
      sc.t += dt;
      // she gathers way slowly, then runs; once afloat she drifts on a little
      if (sc.phase === 'slide') sc.d = T.run * Math.pow(Math.min(1, sc.t / T.slide), 2.2);
      else if (sc.phase === 'sky') sc.d = T.run + T.drift * (1 - Math.exp(-sc.t / 4));
      sc.S?.slide(sc.d, time);
    }
    this.updateGrandma(dt, time);
    this.updateSail();
  }

  /**
   * The sea camera during the launch (game.js updateCamera asks first): from off her quarter, on the
   * harbor's side, following her down the ways; then tipped up for the sky. Returns true while it is ours.
   */
  camera(cam, dt) {
    const sc = this.scene;
    if (!sc?.S) return false;
    const F = sc.S.frame, I = sc.I, w = this.world;
    // (for the sky the view swings round astern of her, so the town and its fireworks stand behind her masts)
    const sky = sc.phase === 'sky' ? smoothstep(0, 5, sc.t) : 0, up = SHIP.half + 34;
    const at = F.ship(lerp(30, 7, sky), 0, lerp(-34 - sc.d * 0.45, -sc.d - 46, sky)), to = F.ship(0, 0, lerp(-sc.d * 0.75, up, sky));
    const x = I.x + at.x, z = I.z + at.z, y = Math.max(w.heightAt(x, z) + 3, lerp(7, 4, sky));
    this._pos ||= new THREE.Vector3(x, y, z);
    this._pos.lerp(_v.set(x, y, z), Math.min(1, dt * 2.5));
    cam.position.copy(this._pos);
    cam.lookAt(I.x + to.x, lerp(5, 34, sky), I.z + to.z);
    return true;
  }

  // -------------------------------------------------------------- the sail with Grandma
  /** Past the rock where she lay, then home. */
  updateSail() {
    const g = this.game, R = this.R, W = this.world.wreck;
    if (g.mode !== 'sailing' || !this.aboard || R.sail !== SAIL.out || !W) return;
    const b = g.boat.pos;
    if (Math.hypot(W.searchPoint.x - b.x, W.searchPoint.z - b.z) > LAUNCH_RULES.rock) return;
    R.sail = SAIL.back;
    g.quests.version++;
    g.audio.play('bell');
    g.ui.banner(LAUNCH.rock.title, LAUNCH.rock.sub);
    g.ui.toast(fill(LAUNCH.rock.says, { captain: this.captain }), 'info');
    g.saveVoyage();
  }

  /** Back at Port Haven with her: Grandma steps ashore, and the ship is yours. */
  async homecoming() {
    const g = this.game, R = this.R, port = g.dockedIsland;
    R.sail = SAIL.done;
    if (g.quests.Q.pinned === 'restore') g.quests.pin('story');
    g.quests.version++;
    g.savePortState();
    g.events.emit('restore', 'home');
    await g.restore.afterDialogs();
    g.ui.closePort();
    await g.ui.showStoryCards([LAUNCH.cards.home]);
    if (g.mode === 'docked') g.ui.openPort(port);
    g.ui.toast(LAUNCH.yours, 'gold');
  }

  /** Grandma beside you at the helm while she is aboard. */
  updateGrandma(dt, time) {
    const g = this.game, boat = g.boat, on = this.aboard && !this.scene && g.mode !== 'title';
    if (!on) { if (this.ex) this.ex.root.visible = false; return; }
    if (!this.ex) {
      this.ex = new Explorer(g.home?.H.gifts.includes('neck:shawl') ? { ...GRANDMA_PROFILE, neck: { style: 'scarf', color: 'cream' } } : GRANDMA_PROFILE);
      this.ex.setPose('ground');
    }
    const ex = this.ex, k = boat.sizeScale;
    if (ex.root.parent !== boat.group) boat.group.add(ex.root);
    ex.root.visible = true;
    ex.root.position.set(0.78 * k, 1.0 * k, -2.7 * k);
    ex.root.rotation.y = 0.2 * Math.sin(time * 0.23);   // she looks about her
    ex.update(dt, time, { footSpeed: 0, grounded: true, vy: 0, turn: 0 });
  }

  // -------------------------------------------------------------- tracking
  /** For the tracker and the journal (restore.js hands over once she is finished). */
  quests() {
    const R = this.R, Q = LAUNCH.quest;
    const step = R.stage === LAST_STAGE ? Q.launch : this.aboard ? (R.sail === SAIL.out ? Q.out : Q.back) : null;
    if (!step) return [];
    return [{ id: 'restore', type: 'story', state: 'active', title: step.title, text: step.text,
      giver: { name: LAUNCH.giver, role: LAUNCH.role, label: step.label }, reward: { gold: 0 } }];
  }

  target() {
    const R = this.R, D = this.world.home.dock, W = this.world.wreck, Q = LAUNCH.quest;
    if (R.stage === LAST_STAGE) return { x: D.x, z: D.z, label: Q.launch.target };
    if (!this.aboard) return null;
    if (R.sail === SAIL.out && W) return { x: W.searchPoint.x, z: W.searchPoint.z, label: Q.out.target };
    return { x: D.x, z: D.z, label: Q.back.target };
  }

  // -------------------------------------------------------------- switching ships
  /** Why you can't change ships here and now, or null. */
  blocker() {
    if (!canSwitch(this.R)) return 'sail';
    if (this.game.mode !== 'docked' || this.game.dockedIsland !== this.world.home) return 'elsewhere';
    return null;
  }

  /** Which ship is the player's boat: her look, her own paint, your upgrades as they are. */
  setShip(ship) {
    const g = this.game;
    this.R.ship = ship === 'his' ? 'his' : 'own';
    g.paintYard?.apply();
    g.applyUpgrades();
  }

  /** At Port Haven's shipwright: step from one ship to the other. */
  switchShip() {
    const g = this.game;
    if (this.blocker()) return false;
    this.setShip(this.R.ship === 'his' ? 'own' : 'his');
    g.audio.play('upgrade');
    g.ui.toast(this.R.ship === 'his' ? LAUNCH.card.tookHis : LAUNCH.card.tookOwn, 'gold');
    g.events.emit('restore', 'ship');
    g.savePortState();
    g.ui.refreshPort?.();
    return true;
  }

  /** The shipwright's card once she is finished (restore.js `card` hands `out` over). */
  card(out) {
    const R = this.R, C = LAUNCH.card;
    if (R.stage === LAST_STAGE) { out.note = C.waiting; return out; }
    out.stage = out.stages;
    out.cur = R.ship === 'his' ? C.sailingHis : C.sailingOwn;
    const why = this.blocker();
    if (why === 'sail') out.note = C.sail;
    else {
      out.note = C.yours;
      out.button = why ? { label: C.elsewhere, enabled: false } : { label: R.ship === 'his' ? C.takeOwn : C.takeHis, enabled: true, act: 'ship' };
    }
    return out;
  }
}
const _v = new THREE.Vector3();
