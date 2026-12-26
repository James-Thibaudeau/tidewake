// The far sea's ports as you sail to them (Phase 24.6b and 24.7: docs/feature-plan.md, "The far harbour" and "The
// eastern ports"): game.far.port. Rowanmouth, Sable's harbour, and the two fishing villages, Warmwell and Lionhead
// (`I.village`: far-rules.js). At any of them: found and docked at, coming to there after a wreck, and a board of what
// it is saying today (no work is posted out here). The rest is the harbour's alone, and asks `atHarbour`: Sable by the
// third pier, the three shares of the house on the hill, and the calm water's name as you sail in. Sable themself is
// far-sable.js.
//
// The harbour's island is number 0 in the far sea, as Port Haven's is at home, and the villages' numbers are home
// islands' too, so nothing here goes through the home sea's 'dock', 'setSail' and 'respawn' events (quests, the story,
// the crew, honours all go by a port's id): game.js says 'farDock' instead, and the save's `savePort` is left at the
// port at home. Docked here, the save is in the far sea with no voyage (state.sea 'far', voyage null), and loads at
// the far port last docked at (state.far.last).
//
// Walking the harbour's town (towns.js) is being in port, so all of this holds on foot too, with two differences: a share of the
// house is mended under a dark screen, the town laid again round you (towns.relay: what the sea has built is lent to the walk),
// and Sable says the day's line themself, on the third pier (greeted).
//
// The rules are far-rules.js (harborTalk, villageTalk, pierLine, nextShare, payShare), the words T.harbor, T.villages and T.house in far-text.js,
// the places far-harbour.js, the house's look town-east-hill.js.
import { FAR } from './config.js';
import { recordKey, portFound, villageOf, villageTalk, harborTalk, pierLine, nextShare, payShare } from './far-rules.js';
import { FAR_TEXT, fillFar, wordsOf } from './far-text.js';
import { SEAS } from './story-text.js';
import { FINAL_CHAPTER } from './rival.js';

const T = FAR_TEXT;
const ROADS = { in: 640, out: 900, again: 150, wait: 7 }; // the calm water's name: how near the harbour, how far off it can be told again, seconds before it can be, and after the harbour's own banner
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class FarPort {
  constructor(far) {
    this.far = far;
    this.roads = { in: false, left: -Infinity, sight: -Infinity }; // the calm water's name: told on sailing in
    this.scene = false; // the lamp's cards are up
  }

  get game() { return this.far.game; }
  get R() { return this.game.state.far; }
  /** Is Sable's story done (the Deep)? Then the house can be bought, and they may be here. */
  get sableDone() { return (this.game.state.rival?.chapter || 0) >= FINAL_CHAPTER; }

  /** The house as far as the save has it, on the island (the far sea is built, or a save has loaded). */
  sync() {
    const F = this.far;
    if (F.world?.mendHouse(this.R.house)) F.streamer.rebuild(F.world.harbour);
  }

  /** A new voyage, or a save loaded. */
  reset() { this.roads.in = false; this.roads.left = this.roads.sight = -Infinity; this.scene = false; }

  // ------------------------------------------------------------ sailing in

  /** The port here to dock at, if any: { prompt, action } (game.js, as at home). */
  interaction(x, z, speed) {
    const g = this.game;
    for (const I of this.far.world.ports) {
      if (Math.hypot(I.dock.x - x, I.dock.z - z) >= 34) continue;
      return Math.abs(speed) < 8 ? { prompt: `Dock at ${this.far.label(I)}`, action: () => g.startDocking(I) } : { prompt: 'Slow down to dock' };
    }
    return null;
  }

  /** A far port's own banner has just been up (far.js sight). */
  sighted() { this.roads.sight = this.game.elapsed; }

  /** Every frame at the helm out there: the calm water round the harbour says its name as you come into it. */
  update() {
    const g = this.game, H = this.far.world.harbour, b = g.boat.pos, d = Math.hypot(b.x - H.x, b.z - H.z), S = this.roads, t = g.elapsed;
    if (S.in) { if (d > ROADS.out) { S.in = false; S.left = t; } return; }
    if (d > ROADS.in || !this.far.seen(H) || t - S.sight < ROADS.wait) return; // (the harbour's own name first)
    S.in = true;
    if (t - S.left > ROADS.again && !g.rival?.racing) g.ui.banner(SEAS.pocket, '');
  }

  // ------------------------------------------------------------ in port

  /** Tied up at far port I (game.arriveAtPort, before it saves; `wreck`: come to there): found, and the last one docked at. */
  tied(I) {
    const R = this.R, first = !portFound(R, I), key = recordKey('far', I);
    if (villageOf(I)) { if (first) R.ports.push(key); } else R.harbour = true;
    R.last = key;
    this.far.markSeen(I);
    if (first) this.game.ui.toast(fillFar(wordsOf(I).found, { harbor: I.name }), 'gold');
  }

  /** Come to in port after a wreck out there (game.respawn). */
  woke(I) { this.game.ui.toast(fillFar(wordsOf(I).wake, { harbor: this.far.label(I) }), 'info'); }

  /** The port you are docked at out here, or null. */
  get here() { const g = this.game; return this.far.out && g.inPort && g.dockedIsland?.port ? g.dockedIsland : null; }

  /** Are you docked at the harbour itself (not at a village)? */
  get atHarbour() { return !!this.here && this.here === this.far.world.harbour; }

  /** What the port you are at is saying today: [{ eyebrow, title, text }], as towns.js harborTalk gives a port's at home. */
  talk() {
    const V = villageOf(this.here), said = V && T.villages[V].talk, day = this.game.state.day || 1;
    const L = said ? said[villageTalk(said.length, day)] : T.harbor.talk[harborTalk(this.R, this.sableDone, day)];
    return [{ eyebrow: T.harbor.talkEyebrow, title: L.title, text: L.text, said: `${L.title}. ${L.text}` }];   // (`said`: in the street, where no title stands over it to say who "them" is)
  }

  /** Sable's line by the third pier today, or null anywhere else, or while they aren't there (the race in comes first: far-sable.js). */
  sableLine() {
    if (!this.atHarbour || !this.R.raced || !this.R.quay || !this.sableDone) return null;
    return [...T.sable.pier, T.sable.up][pierLine(this.R, T.sable.pier.length, this.game.state.day || 1)];
  }

  /**
   * Docked, once the port screen is up ('farDock': far.js): the town on the quay, the first time after the race in; or the
   * lamp's cards, if a reload came before they were read.
   */
  async docked(I) {
    const g = this.game, R = this.R;
    await sleep(60);
    if (g.mode !== 'docked' || g.dockedIsland !== I || this.scene || !this.atHarbour) return;
    if (R.raced && !R.quay) {
      this.scene = true;
      g.ui.closePort();
      await g.rival.scene(this.deck(T.sable.quay));
      R.quay = true;
      R.greet = g.state.day || 1; // (they have had their say today)
      if (g.mode === 'docked') { g.savePortState(); g.ui.openPort(I); }
      this.scene = false;
    } else if (R.house >= FAR.house.shares && !R.lamp) await this.light();
  }

  /** Casting off (game.setSail): Sable calls the day's line across from the third pier, once a day (it is on the board too). */
  left() {
    const g = this.game, day = g.state.day || 1, line = this.sableLine();
    if (!line || this.R.greet === day || g.rival.act?.type !== 'waiting') return;
    this.R.greet = day;
    g.rival.say(T.sable.card, [line]);
  }

  /** Sable has said the day's line to your face, on the pier (town-people-play.js): it is in the log, and not called across again as you cast off. */
  greeted() {
    const line = this.sableLine();
    if (!line) return;
    this.R.greet = this.game.state.day || 1;
    this.game.rival.remember(T.sable.card, [line]);
  }

  // ------------------------------------------------------------ the house on the hill

  /** The house's card on the board, or null: { title, text, shares: [{ name, paid, next }], pay, can }. */
  houseCard() {
    const n = this.atHarbour ? nextShare(this.R, this.sableDone) : null;
    if (!n) return null;
    const H = T.house;
    return {
      title: H.title, text: H.text, shares: H.shares.map((name, i) => ({ name, gold: FAR.house.share, paid: i + 1 < n, next: i + 1 === n })),
      share: H.shares[n - 1].replace(/^The /, ''), gold: FAR.house.share, can: this.game.state.banked >= FAR.house.share,
    };
  }

  /** Pay the next share: the house is mended that far, at once (on foot, while the picture is dark, and it is shown to you over the roofs); and with the last, the lamp in its window at dusk. */
  async pay() {
    const g = this.game, st = g.state;
    if (this.scene || !this.houseCard()) return null;
    const r = payShare(this.R, st.banked, this.sableDone);
    if (!r.paid) return null;
    this.R.house = r.far.house;
    st.banked = r.gold;
    g.audio.play('upgrade');
    g.savePortState();
    if (g.towns.walking) { g.ui.closePort(); await g.towns.relay(() => this.sync(), this.hill); } else this.sync();
    g.ui.toast(T.house.paid[r.paid - 1], 'gold');
    g.ui.refreshPort();
    if (this.R.house >= FAR.house.shares) await this.light();
    return r.paid;
  }

  /** The house's front, in the space of the town being walked: { x, y, z }, or null. */
  get hill() { const H = this.game.ashore.level?.town?.house; return H ? { x: H.x, y: H.floor + 2.5, z: H.z } : null; }

  /**
   * The lamp, once the last share is paid: the evening comes in over the harbour (the hour goes on to dusk, unless it is
   * past it already), and the two cards. Told once: a reload before they are read has them again at the next docking.
   */
  async light() {
    const g = this.game, st = g.state, I = g.dockedIsland;
    if (this.R.lamp || this.R.house < FAR.house.shares || this.scene) return;
    this.scene = true;
    await sleep(2600); // (the third share's own word first)
    if (g.inPort && g.dockedIsland === I) {
      g.ui.closePort();
      await g.ui.fade(1, 0.8);
      if (g.towns.walking) g.towns.show(this.hill, Infinity);
      if (st.dayT > 0.2 && st.dayT < FAR.crossing.dusk) st.dayT = FAR.crossing.dusk;
      await g.ui.fade(0, 1.4);
      await g.rival.scene(this.deck(T.house.light));
      if (g.towns.walking) g.towns.show(null);
      this.R.lamp = true;
      if (g.inPort) g.savePortState();
      if (g.mode === 'docked') g.ui.openPort(I, 'quests');
    }
    this.scene = false;
  }

  /** A deck of story cards with the harbour's name in it (the captain's is the cards' own to fill). */
  deck(cards) { return cards.map((c) => ({ ...c, text: fillFar(c.text, { harbor: T.harbor.name }) })); }
}
