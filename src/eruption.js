// The mountain wakes (docs/feature-plan.md, Phase 13): the event, from the game's side.
//   - the omens: harbor talk at Saltmarsh Harbor about its mountain (a card on the Quest
//     Board) and, once Journal IV is found, a low rumble now and then while you are docked;
//   - the call, once it may open (waitsFor in eruption-rules.js): within ERUPTION.call of
//     Saltmarsh, a boom, the smoke and the bell; docked at another port, a story card and
//     the top card on its Quest Board. A tracked quest, and no clock;
//   - the run, within ERUPTION.arrive of its dock: eruption-run.js;
//   - afterwards: the beach, the free repair, the keepsake, and the world changed for good
//     (world.applyEruption: Old Saltmarsh burning at sea, the port moved to a camp on
//     Saffron Reach, and everything keyed to the port moved with it: movePort);
//   - and after that, the refugees' five quests and the town growing back (13.3:
//     eruption-quests.js, held here as `refugees`), and the bell rung when you dock.
// The mountain itself on fire is sea-eruption.js: stood on the summit here while the town
// is still there, and built by the island streamer for Old Saltmarsh afterwards.
// state.eruption = { stage, trip, you, sable, quests, day } (see eruption-rules.js).
import { ERUPTION } from './config.js';
import { reached, canOpen, atTripStart, movePort, tallyKey, bellHung, talkNow } from './eruption-rules.js';
import { OMENS, NAMES, CALL, BEACH, AFTER } from './eruption-text.js';
import { EVACUATION } from './rival-text.js';
import { FINAL_CHAPTER } from './rival.js';
import { Run } from './eruption-run.js';
import { Refugees } from './eruption-quests.js';
import { buildSaltmarshFire } from './sea-eruption.js';
import { glowTexture } from './world.js';
import { drawnHeight } from './island-forms.js';
import { setAshfall } from './sea-zones.js';
import { lerp, bearingDeg, headingOf, wrapAngle } from './util.js';

const JOURNALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const POINTS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
const dirWord = (dx, dz) => POINTS[Math.round(bearingDeg(headingOf(dx, dz)) / 45) % 8];
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (v[k] ?? m));
export const KEEPSAKE = 'neck:ashKerchief';

export class Eruption {
  constructor(game) {
    this.game = game;
    this.timer = null;   // seconds (game time) until the next rumble, while docked at Saltmarsh
    this.rumbles = 0;    // how many this visit
    this.look = 0;       // seconds until the call next looks whether it may open
    this.run = new Run(this);
    this.refugees = new Refugees(this);   // the town's five quests afterwards (eruption-quests.js)
    this.mountain = null; // the mountain on fire, while the town is still there (sea-eruption.js)
    this.beachT = 0;      // seconds of the beach's music left
    game.events.on('dock', (I) => this.onDock(I));
    game.events.on('setSail', () => { this.timer = null; });
  }

  get E() { return this.game.state.eruption; }
  /** Saltmarsh Harbor (Old Saltmarsh afterwards), and Saffron Reach (New Saltmarsh). */
  get from() { return this.game.world.islands[ERUPTION.from]; }
  get to() { return this.game.world.islands[ERUPTION.to]; }

  /** The mountain is still only a mountain: the omens show until the call. */
  get quiet() { return !reached(this.E, 'called'); }
  /** The run is on: the sea events, Sable's other business and the ports' own prompts wait. */
  get busy() { return this.E?.stage === 'run'; }
  /** The boat is held alongside while townsfolk come aboard or go ashore. */
  get hold() { return this.busy && this.run.hold; }
  /** How much of the sail's drive the boat keeps (less, full of townsfolk). */
  get drive() { return this.busy && this.run.loaded ? ERUPTION.loaded.speed : 1; }
  /** The upgrade values the boat sails by: a loaded boat turns wider. */
  helm(up) {
    if (!(this.busy && this.run.loaded)) return up;
    const h = (this._helm ||= {});
    Object.assign(h, up);
    h.rudder = up.rudder * ERUPTION.loaded.turn;
    return h;
  }

  /** The rumbles come once this journal (or a later one) is found. */
  get rumbling() {
    const story = this.game.story, at = JOURNALS.indexOf(ERUPTION.omen.journal);
    return this.quiet && !!story && JOURNALS.slice(at).some((id) => story.has(id));
  }

  // ------------------------------------------------------------ a voyage
  /**
   * A voyage was started or loaded (game.js, before the boat is placed): the world as the
   * save has it, the mountain as far gone as the stage says, and the run taken up again.
   * Returns true if it placed the boat itself (mid-run).
   */
  load() {
    const g = this.game, E = this.E, W = g.world;
    this.run.stop();
    this.timer = null;
    this.beachT = 0;
    if (E.stage === 'run') Object.assign(E, atTripStart(E));
    const done = E.stage === 'done';
    if (W.applyEruption(done, NAMES)) { g.streamer.rebuild(this.from); g.streamer.rebuild(this.to); }
    this.refugees.grow();   // the new town, as far along as this save has it
    this.stir(E.stage === 'called' || E.stage === 'run');
    setAshfall(0, 1);
    this.run.ash = 0;
    g.weather.hold(E.stage === 'called' ? ERUPTION.fair.weather : null);
    if (E.stage !== 'run') return false;
    this.run.start(false);
    return true;
  }

  /** The mountain smoking (on) or still green (off): the summit's wisp goes, and the fire stands on top. */
  stir(on) {
    const g = this.game, A = this.from;
    if (!A) return;
    const quiet = !on && !A.ashen;
    if (A.mountain !== quiet && !A.ashen) { A.mountain = quiet; g.streamer.rebuild(A); }
    if (on && !this.mountain) {
      const M = buildSaltmarshFire({ I: A, ground: drawnHeight(A), glowMap: glowTexture(), level: 1 });
      M.group.position.set(A.x, 0, A.z);
      g.scene.add(M.group);
      this.mountain = M;
    } else if (!on && this.mountain) {
      g.scene.remove(this.mountain.group);
      this.mountain.dispose();
      this.mountain = null;
    }
  }

  // ------------------------------------------------------------- omens
  onDock(I) {
    this.rumbles = 0;
    this.timer = I.id === ERUPTION.from && this.rumbling ? lerp(...ERUPTION.omen.first, Math.random()) : null;
    // the call, docked somewhere else: a story card, then the top card on the board
    if (I.id !== ERUPTION.from && this.mayOpen()) this.call(I);
    // New Saltmarsh's bell, once it hangs in the tower (not on the evening it is hung: its card rings it)
    if (I.id === ERUPTION.to && bellHung(this.E) && !this.refugees.hungNow) {
      this.game.audio.play('bell', { n: 3, volume: 0.45 });
      this.game.ui.toast(AFTER.bell, 'info');
    }
  }

  /** The ground rumbles under the harbor: a sound, a line, and the first one is remembered. */
  rumble() {
    const g = this.game;
    g.audio.play('rumble');
    g.ui.toast(OMENS.rumble[this.rumbles % OMENS.rumble.length], 'info');
    this.rumbles++;
    this.timer = lerp(...ERUPTION.omen.every, Math.random());
    if (this.E.stage === 'none') { this.E.stage = 'omen'; g.savePortState(); }
  }

  // ------------------------------------------------------------- update
  update(dt) {
    const g = this.game, E = this.E, b = g.boat.pos;
    if (this.timer != null && g.mode === 'docked' && g.dockedIsland?.id === ERUPTION.from) {
      this.timer -= dt;
      if (this.timer <= 0) this.rumble();
    }
    this.mountain?.update(g.elapsed, g.env.night);
    this.refugees.update(dt, g.elapsed);
    if (this.beachT > 0) this.beachT -= dt;
    if (E.stage === 'run') return this.run.update(dt);
    if (this.run.ash > 0) { this.run.ease(dt, 0, 1); }
    if (g.mode !== 'sailing') return;
    // the call at sea, within sight of the smoke
    if (this.quiet && (this.look -= dt) <= 0) {
      this.look = 2;
      if (Math.hypot(this.from.x - b.x, this.from.z - b.z) < ERUPTION.call && this.mayOpen()) this.call(null);
    }
    if (E.stage === 'called') this.fairWind(dt);
    // the run, once you are there
    if (E.stage === 'called' && Math.hypot(this.from.dock.x - b.x, this.from.dock.z - b.z) < ERUPTION.arrive && !g.rival?.exclusive) this.begin();
  }

  // -------------------------------------------------------------- the call
  /** Islands something else needs as they are: a tracked quest's or step's target (parcels follow the port, so not theirs). */
  busyIslands() {
    const g = this.game, Q = g.quests, out = [];
    if (!Q) return out;
    for (const q of Q.tracked) {
      if (q.type === 'deliver' || q.id === 'eruption') continue;
      let t = null;
      try { t = Q.target(q); } catch { t = null; }
      if (!t) continue;
      for (const id of [ERUPTION.from, ERUPTION.to]) {
        const I = g.world.islands[id];
        if (Math.hypot(t.x - I.x, t.z - I.z) < I.bound + 60) out.push(id);
      }
    }
    return out;
  }

  mayOpen() {
    const g = this.game, R = g.rival?.R;
    if (!this.quiet || !R) return false;
    return canOpen({ stage: this.E.stage, chapter: R.chapter, day: g.state.day || 1, metDay: R.flags.day ?? 0, live: !!g.rival.act, busy: this.busyIslands() });
  }

  /** The mountain wakes: at sea (`port` null) a boom, the smoke and the bell; docked at `port`, a story card. */
  call(port) {
    const g = this.game, A = this.from, at = port ? port.dock : g.boat.pos, dir = dirWord(A.x - at.x, A.z - at.z);
    this.E.stage = 'called';
    this.stir(true);
    g.weather.hold(ERUPTION.fair.weather);   // a fresh breeze to answer it with (fairWind)
    g.quests?.pin('eruption');
    g.audio.play('boom', { volume: 0.8 });
    if (port) {
      g.ui.showStoryCards([{ art: 'harbor', title: CALL.card.title, text: fill(CALL.card.text, { dir }) }]).then(() => g.ui.refreshPort?.());
    } else {
      g.ui.toast(CALL.boom, 'warn');
      g.ui.banner(CALL.banner[0], fill(CALL.banner[1], { dir }));
      setTimeout(() => { if (this.E.stage === 'called') { g.ui.toast(CALL.bell, 'info'); g.audio.play('bell', { n: 6, volume: 0.35 }); } }, 6000);
    }
    port ? g.savePortState() : g.saveVoyage();
  }

  /**
   * Once the call has come, the wind comes round to carry you there: while you are heading
   * for Saltmarsh, it sets you on your best point of sail for its dock (boat.js pointOfSail).
   * Sail anywhere else and it wanders as it always does.
   */
  fairWind(dt) {
    const g = this.game, w = g.weather, b = g.boat, D = this.from.dock, F = ERUPTION.fair;
    const to = headingOf(D.x - b.pos.x, D.z - b.pos.z);
    if (Math.abs(wrapAngle(b.heading - to)) > F.within) return;
    const want = [to - Math.PI + F.reach, to - Math.PI - F.reach].sort((p, q) => Math.abs(wrapAngle(p - w.windAngle)) - Math.abs(wrapAngle(q - w.windAngle)))[0];
    w.windAngle += wrapAngle(want - w.windAngle) * (1 - Math.exp(-dt / F.ease));
  }

  /** The run begins: the Redwing comes in, and Sable hails you. */
  begin() {
    const E = this.E;
    Object.assign(E, { stage: 'run', trip: 1, you: 0, sable: 0 });
    this.game.audio.play('bell', { n: 6, volume: 0.6 });
    this.run.start(true);
    this.game.saveVoyage();
  }

  // ------------------------------------------------------------ the end
  /** Both ships have put their last boatloads ashore: the beach. */
  checkDone() {
    const r = this.run;
    if (this.E.stage === 'run' && r.pLanded >= 3 && r.sLanded >= 3 && !this.ending) this.finish();
  }

  async finish() {
    const g = this.game, E = this.E, s = g.state, R = g.rival.R, B = this.to;
    this.ending = true;
    E.stage = 'done';
    E.trip = 0;
    E.day = g.state.day || 1;   // (the town asks for nothing until tomorrow)
    R.flags.eruption = { you: E.you, sable: E.sable };
    // the fade: the whole town on the beach, the mountain burning across the water
    await g.ui.fade(1, 1.2);
    this.run.stop();
    this.stir(false);
    g.weather.hold(null);
    g.weather.set('cloudy');
    if (g.world.applyEruption(true, NAMES)) { g.streamer.rebuild(this.from); g.streamer.rebuild(this.to); }
    movePort(s);
    // the town's thanks: the hull, free, there and then, and a keepsake to wear
    s.health = g.boat.maxHealth;
    g.unlockCosmetic(KEEPSAKE, 'story');
    g.placeAtDock(B);
    g.boat.speed = 0;
    g.mode = 'docked';
    g.dockedIsland = B;
    s.savePort = B.id;
    g.savePortState();
    this.beachT = 90;
    await g.ui.fade(0, 1);
    const friend = R.chapter >= FINAL_CHAPTER, v = { you: E.you, sable: E.sable };
    const deck = [...BEACH.first, ...BEACH.tally[tallyKey(E.you, E.sable)], ...(friend ? BEACH.friend : BEACH.rival)]
      .map((c, i) => ({ ...c, title: c.title || (i ? '' : BEACH.title), text: fill(c.text, v) }));
    await g.rival.scene(deck);
    g.ui.toast(BEACH.repair, 'gold');
    g.ui.toast(`${BEACH.keepsake.name}. ${BEACH.keepsake.text}`, 'gold');
    this.ending = false;
    g.arriveAtPort(B);
  }

  /** game.wreck(): during the run there is no wreck. Returns true if it took over. */
  rescue() { return this.busy ? this.run.rescue() : false; }
  /** game.js, after the fade: where you come to. */
  rescued() { return this.run.rescued(); }

  // ------------------------------------------------------- what is shown
  /** The run's prompt at either dock ({ prompt, action? }), or a crate's afterwards, or null. */
  interaction(x, z, speed) { return this.busy ? this.run.interaction(x, z, speed) : this.refugees.interaction(x, z, speed); }

  /** After the sky has set the fog: the ash cuts how far you can see. */
  afterEnv() {
    const f = this.game.scene.fog;
    if (f && this.run.ash > 0) f.far = this.run.seeing(f.far);
  }

  /** What the score should do (music-cues.js): null, or { kind: call | sable | run | beach, trip, sable }. */
  musicMoment() {
    const g = this.game, E = this.E, b = g.boat.pos;
    if (g.mode === 'ashore' || g.mode === 'title') return null;
    if (this.beachT > 0 && E.stage === 'done') return { kind: 'beach' };
    if (g.mode !== 'sailing') return null;
    if (E.stage === 'run') return this.run.musicMoment();
    if (E.stage === 'called' && Math.hypot(this.from.x - b.x, this.from.z - b.z) < ERUPTION.call) return { kind: 'call' };
    return null;
  }

  /** The tracker's story step: "Smoke over Saltmarsh", then the run's. */
  quests() {
    const E = this.E;
    if (E.stage !== 'called' && E.stage !== 'run') return [];
    const S = E.stage === 'run' && this.run.active ? this.run.step().step : CALL.step;
    return [{ id: 'eruption', type: 'story', state: 'active', title: S.title, text: S.text, giver: { name: NAMES.sister, role: CALL.board.eyebrow, label: CALL.board.eyebrow }, reward: { gold: 0 } }];
  }

  /** Where the tracker points: { x, z, label }. */
  target() {
    if (this.E.stage === 'run' && this.run.active) { const t = this.run.step(); return { x: t.x, z: t.z, label: t.label }; }
    const D = this.from.dock;
    return { x: D.x, z: D.z, label: this.from.name };
  }

  /**
   * What the Quest Board at `port` says about the mountain: { eyebrow, title, text,
   * button? }, or null. At Saltmarsh before the call, harbor talk; anywhere else once it
   * has called, the call itself; at New Saltmarsh afterwards, the camp's talk, as far on as it is.
   */
  portNote(port) {
    const E = this.E, day = (this.game.state.day || 1) - 1;
    if (!port) return null;
    if (port.id === ERUPTION.from && this.quiet) {
      const T = OMENS.talk[day % OMENS.talk.length];
      return { eyebrow: OMENS.eyebrow, title: T.title, text: T.text };
    }
    if (E.stage === 'called' && port.id !== ERUPTION.from) return { ...CALL.board };
    if (E.stage === 'done' && port.id === ERUPTION.to) {
      const now = talkNow(AFTER.talk, E.quests), T = now[day % now.length];
      return { eyebrow: AFTER.eyebrow, title: T.title, text: T.text };
    }
    return null;
  }

  /** The board's "Track it". */
  track() { this.game.quests?.pin('eruption'); this.game.ui.toast(CALL.still, 'info'); }

  /** What Sable learned you can learn from this (the journal's Captain Sable tab), once it is over. */
  learned() { return reached(this.E, 'done') ? EVACUATION.learned : null; }
}
