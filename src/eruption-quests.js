// The refugees' quests (docs/shipped-plans.md, "The refugees' quests"): five on New
// Saltmarsh's Quest Board under their own heading, one at a time, from the game's side.
//   - the board's card (ui/port.js asks `card`), and taking the quest on (`accept`);
//   - "What floats": five crates afloat in the channel, fished out as you sail by
//     (`interaction`, `fish`), drawn here; they are not lost in a wreck (they float);
//   - the other four are retrieve quests (quests.js) whose item waits at a named spot
//     on Old Saltmarsh's level (ashore.js reads `q.spot`), offered only once that island
//     can be landed on, and shown but locked until your anchor holds there;
//   - handing one in at New Saltmarsh (`onComplete`): its card, its gold, its reward
//     (an island on your chart, a paint, the bell), and the town grown by one look
//     (world.growTown: sea-camp.js draws it).
// What is fair and what is saved are eruption-rules.js's (REFUGEE_QUESTS, refugeeOffer,
// state.eruption.quests); every word is eruption-text.js's. The quest being done is an
// ordinary quest in state.quests.active marked `refugee: <id>`: it takes no slot and
// can't be given up.
import * as THREE from 'three';
import { ERUPTION } from './config.js';
import { REFUGEE_QUESTS, refugeeOffer, refugeeQuestId, townStage, crateSpots, crateWaters } from './eruption-rules.js';
import { REFUGEES, AFTER, NAMES } from './eruption-text.js';
import { siteBeam } from './quests.js';
import { propMesh } from './props.js';
import { waveHeight } from './waves.js';

const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (v[k] ?? m));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);

export class Refugees {
  constructor(eruption) {
    this.eruption = eruption;
    this.game = eruption.game;
    this.crates = new Map();   // index -> a crate afloat (a group in the sea's scene)
    this.places = null;        // where the five float, once asked
    this.hungNow = false;      // the bell was handed in at this dock: the card rings it, not the dock
    this.game.events.on('quest:complete', (q, port) => this.onComplete(q, port));
    this.game.events.on('setSail', () => { this.hungNow = false; });
  }

  get E() { return this.game.state.eruption; }
  get old() { return this.eruption.from; }
  get town() { return this.eruption.to; }
  /** The refugee quest being done, or null. */
  get quest() { return this.game.quests?.active.find((q) => q.refugee) || null; }
  words(id) { return REFUGEES.quests.find((T) => T.id === id); }

  // ------------------------------------------------------------- the board
  /**
   * The town's card on New Saltmarsh's board, or null:
   * { id, state: offer | locked | active, giver, title, text, gold, status? }.
   */
  card(port) {
    const g = this.game, A = this.old;
    if (!port || port.id !== ERUPTION.to || !g.quests) return null;
    const q = this.quest;
    const O = refugeeOffer({ eruption: this.E, day: g.state.day || 1, active: q?.refugee || null, landable: !!g.ashore?.canLand(A), holds: !!g.refits?.holds(A) });
    if (!O) return null;
    const T = this.words(O.quest.id);
    return {
      id: O.quest.id, state: O.state, giver: T.giver, title: T.title, text: T.text, gold: O.quest.gold,
      status: O.state === 'locked' ? AFTER.tooHot : O.state === 'active' ? g.quests.status(q) : '',
    };
  }

  /** You say you'll do it: the quest is yours (docked at New Saltmarsh, or walking it). */
  accept() {
    const g = this.game, B = this.town, A = this.old, C = g.inPort && g.dockedIsland === B ? this.card(B) : null;
    if (!C || C.state !== 'offer') return false;
    const def = REFUGEE_QUESTS.find((Q) => Q.id === C.id), T = this.words(def.id), Qs = g.quests;
    const q = {
      id: refugeeQuestId(def.id), refugee: def.id, type: def.kind, from: B.id, state: 'active', acceptedDay: g.state.day || 1,
      giver: { name: T.giver, role: NAMES.new }, reward: { gold: def.gold }, title: T.title, text: T.text, item: T.item,
    };
    if (def.kind === 'retrieve') Object.assign(q, { target: A.id, spot: def.spot, hint: { x: A.x, z: A.z, r: A.r + 220 } });
    else q.got = [];
    Qs.Q.active.push(q);
    Qs.Q.done = Qs.Q.done.filter((x) => x !== q.id);
    Qs.pin(q.id);
    Qs.syncHold();
    Qs.version++;
    g.events.emit('quest:accept', q);
    g.audio.play('click');
    g.ui.toast(`Quest taken: ${q.title}`, 'info');
    g.savePortState();
    return true;
  }

  // ------------------------------------------------------------ the tracker
  /** Where a refugee quest points (quests.js asks first): { x, z, r?, label }. */
  target(q) {
    const T = this.words(q.refugee), A = this.old, B = this.town;
    if (!T) return null;
    if (q.type === 'gather') {
      const label = fill(T.status, { n: q.got.length });
      if (q.state === 'ready') return { x: B.dock.x, z: B.dock.z, label: REFUGEES.back };
      return { ...crateWaters(A.dock, B.dock), label };
    }
    if (q.state === 'ready') return { x: B.dock.x, z: B.dock.z, label: T.status };
    return { x: A.x, z: A.z, label: T.status };
  }

  /** What the hold calls what is aboard for a refugee quest, or null for nothing yet. */
  aboard(q) {
    if (q.type === 'gather') return q.got.length ? `${q.item}${q.got.length > 1 ? ` × ${q.got.length}` : ''}` : null;
    return q.state === 'ready' ? q.item : null;
  }

  /** Wrecked with the item aboard: it is back on the old island. */
  lostLine(q) { return fill(REFUGEES.lost, { item: lc(q.item.replace(/^The /, '')) }); }

  // ------------------------------------------------------------- the crates
  /** Where the five crates float: open water in the channel, clear of rocks and shores. */
  spots() {
    const W = this.game.world;
    return (this.places ||= crateSpots(this.old.dock, this.town.dock, (x, z) => W.heightAt(x, z) < -9 && !W.rockHit(x, z, 30)));
  }

  /** The crate within reach of (x, z) that is still afloat: its index, or -1. */
  crateNear(q, x, z) {
    const S = this.spots();
    for (let i = 0; i < S.length; i++) if (!q.got.includes(i) && Math.hypot(S[i].x - x, S[i].z - z) < ERUPTION.quests.reach) return i;
    return -1;
  }

  /** Sailing by a crate: { prompt, action? }, or null. */
  interaction(x, z, speed) {
    const q = this.quest;
    if (!q || q.type !== 'gather' || q.state !== 'active') return null;
    const i = this.crateNear(q, x, z);
    if (i < 0) return null;
    if (Math.abs(speed) >= ERUPTION.quests.speed) return { prompt: REFUGEES.slow };
    return { prompt: this.words(q.refugee).prompt, action: () => this.fish(q, i) };
  }

  /** A crate comes aboard; the last one sends you back to the town. */
  fish(q, i) {
    const g = this.game, T = this.words(q.refugee);
    if (q.got.includes(i)) return;
    q.got.push(i);
    if (q.got.length >= this.spots().length) q.state = 'ready';
    g.quests.syncHold();
    g.quests.version++;
    g.audio.play('treasure');
    g.ui.banner(q.item, fill(T.status, { n: q.got.length }));
    if (q.state === 'ready') g.ui.toast(REFUGEES.back, 'info');
    g.events.emit('quest:progress', q);
    g.saveVoyage();
  }

  /** Every frame: the crates still afloat ride the swell, each under a thin beam of light. */
  update(dt, time) {
    const g = this.game, q = g.mode === 'title' ? null : this.quest, on = q?.type === 'gather' && q.state === 'active';
    if (!on && !this.crates.size) return;
    const S = on ? this.spots() : [];
    for (const [i, m] of this.crates) {
      if (on && !q.got.includes(i)) continue;
      g.scene.remove(m);
      this.crates.delete(i);
    }
    for (let i = 0; i < S.length; i++) {
      if (q.got.includes(i)) continue;
      let m = this.crates.get(i);
      if (!m) {
        m = new THREE.Group();
        const beam = siteBeam(), box = new THREE.Group(), a = propMesh('crate'), b = propMesh('crate');
        beam.scale.set(0.45, 0.4, 0.45);
        a.rotation.set(0.25, i * 1.3, 0.12);
        b.position.set(1.5, -0.15, 0.9); b.rotation.set(-0.2, i * 0.7 + 1, 0.3); b.scale.setScalar(0.8);
        box.add(a, b);
        m.add(beam, box);
        m.userData.box = box;
        m.position.set(S[i].x, 0, S[i].z);
        g.scene.add(m);
        this.crates.set(i, m);
      }
      const box = m.userData.box;
      box.position.y = waveHeight(S[i].x, S[i].z) + 0.15 + Math.sin(time * 1.7 + i * 2.1) * 0.12;
      box.rotation.y += dt * 0.1;
    }
  }

  // ------------------------------------------------------------- handing in
  /** The town as far along as the quests done say: true if its look changed (and it was drawn again). */
  grow() {
    const g = this.game, done = this.E.stage === 'done';
    if (!g.world.growTown(done ? townStage(this.E.quests) : 0)) return false;
    g.streamer?.rebuild(this.town);
    return true;
  }

  /** A refugee quest was handed in at New Saltmarsh (quests.js complete): the count, the pay and the reward, then its card. */
  async onComplete(q, port) {
    const g = this.game, s = g.state, E = this.E, ui = g.ui;
    const def = q?.refugee ? REFUGEE_QUESTS.find((Q) => Q.id === q.refugee) : null, T = def && this.words(def.id);
    if (!def || E.quests !== def.n - 1) return;
    E.quests = def.n;
    s.banked += def.gold;
    s.stats.quests = (s.stats.quests || 0) + 1;
    const island = def.chart ? g.quests.chartNearest(this.old) : null;
    if (def.paint && !s.paints.includes(def.paint)) s.paints.push(def.paint);
    if (def.bell) this.hungNow = true;
    this.grow();
    g.savePortState();
    // its card, after any scene the dock plays; then what it paid
    await sleep(60);
    while (ui.isStoryOpen || ui.isFoundOpen) await sleep(200);
    g.audio.play('treasure');
    const wasOpen = !ui.el.portScreen?.classList.contains('hidden');
    ui.closePort();
    if (def.bell) setTimeout(() => g.audio.play('bell', { n: 2, volume: 0.5 }), 900);
    await ui.showStoryCards([{ art: 'harbor', title: T.title, text: fill(T.done, { captain: s.profile?.name || 'Captain' }) }]);
    if (g.mode === 'docked' && wasOpen) ui.openPort(port, 'quests');
    if (def.gold) ui.toast(`+${def.gold} gold`, 'gold');
    if (island) ui.toast(fill(REFUGEES.charted, { island: island.name }), 'gold');
    if (def.paint && T.paint) ui.toast(T.paint, 'gold');
  }
}
