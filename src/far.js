// The far sea, the game's side (Phase 24.2: docs/feature-plan.md, "Past the edge of the chart"):
// game.far. Fitting out at Port Haven's Stores, the edge's card, the crossing out and home (its scene
// is far-crossing.js), which sea is live, provisions by the day out there and running out, a wreck out
// there, the far islands seen, the chart's far page inked as she sails (24.3: drawn by ui/far-chart.js), and
// naming a far island: the card on its beach (24.4: ashore.js calls landed), and changing a name in port.
//
// Which sea is live: `game.world` is always the home sea, because everything that keeps a record by an
// island's id (quests, the story, the crew, the chart, honours) is the home sea's. The sea the boat is
// in is `game.seaWorld`, and switching it (useSea) swaps what is drawn and sailed: the islands built
// (`game.streamer`), the ocean's shallows (its shore map) and the waves' zones on the CPU and in the
// shaders (waves.js, setWaveSea). Out there the home sea's systems that live by its islands keep still
// (game.js asks `far.away`). The far sea's World is built the first time it is needed: in the crossing.
//
// His last cairn's island (24.5) is the one far island with a name before you came: T.cairn.name (called, sight).
//
// The far harbour and the two fishing villages as ports are far-port.js (far.port), Sable out there far-sable.js (far.sable),
// Wren's calls and what his crew say far-crew.js (far.crew).
//
// The rules are far-rules.js (pure), the words far-text.js, the numbers FAR in config.js.
import { FAR, SECRET_ISLANDS } from './config.js';
import { World, IslandStreamer } from './world.js';
import { shoreMap } from './ocean.js';
import { setWaveSea } from './waves.js';
import { mayCross, buyStores, useStores, storesOut, afterCrossing, voyageEnds, edgeLeadsTo, voyageAt, recordKey, portFound, daysLeft, nameable, nameOf, giveName, mayRename, finishMap, namesInUse, suggestNames, inkAround, packMap, unpackMap } from './far-rules.js';
import { NAMES } from './eruption-text.js';
import { canSwitch } from './restore-rules.js';
import { FAR_TEXT, fillFar, wordsOf } from './far-text.js';
import { Crossing } from './far-crossing.js';
import { FarPort } from './far-port.js';
import { FarSable } from './far-sable.js';
import { FarCrew } from './far-crew.js';
import { esc } from './ui/shared.js';

const T = FAR_TEXT;

export class Far {
  constructor(game) {
    this.game = game;
    this.live = 'home';               // the sea drawn and sailed: 'home' | 'far'
    this.world = null;                // the far sea's World, built when first needed
    this.homeStreamer = game.streamer;
    this.homeShore = game.ocean.uniforms.uShoreMap.value; // (main.js drew the home sea's shallows)
    this.crossing = null;             // the crossing's scene while it runs (far-crossing.js)
    this.offered = false;             // the edge's card has been shown on this run at the edge
    this.turned = null;               // why the edge's current last turned a ship ('own' | 'stores'), for the shipwright
    this.bits = null;                 // the far page's grid, unpacked from state.far.map when first asked for (mapBits)
    this.inkT = 0;                    // till the page is next inked round the boat
    this.naming = false;              // the naming card is up
    this.port = new FarPort(this);    // the far ports: docking, their boards, the house on the harbour's hill
    this.sable = new FarSable(this);  // the race in, and the Redwing at the third pier
    this.crew = new FarCrew(this);    // Wren's calls, and his crew's lines
    game.events.on('dock', (I) => this.docked(I));
    game.events.on('farDock', (I) => { this.sable.docked(); this.port.docked(I); });
  }

  /** The save's record of the far sea (state.far: far-rules.js, normalizeFar). */
  get R() { return this.game.state.far; }
  /** In the far sea. */
  get out() { return this.live === 'far'; }
  /** Out there, or crossing: the home sea's systems that live by its islands keep still (game.js). */
  get away() { return this.live === 'far' || !!this.crossing; }

  // ------------------------------------------------------------ which sea is live

  /** The far sea's World, its islands' streamer and its shallows: built the first time they are asked for. */
  farWorld() {
    if (!this.world) {
      const g = this.game;
      this.world = new World(FAR.seed, 'far');
      for (const I of this.world.islands) I.treasureTaken = true; // the far sea pays in names, not gold: no beams
      this.streamer = new IslandStreamer(g.scene, this.world, this.homeStreamer.quality);
      this.shore = shoreMap(this.world.shores(), this.world.half);
    }
    this.port.sync(); // (the house on the hill, as far as this save has paid for it)
    // (a save from before the villages had two islands more to name: with the rest named already, its map is finished as it is)
    const fin = finishMap(this.R, this.world, this.game.state.day);
    if (fin.now) this.R.finished = fin.far.finished;
    return this.world;
  }

  /** Make `sea` ('home' | 'far') the live sea: its islands drawn, its shallows, its waves. The boat is not moved. */
  useSea(sea) {
    const g = this.game, to = sea === 'far' ? 'far' : 'home';
    if (to === this.live) return;
    if (to === 'far') this.farWorld();
    g.streamer.clear();
    this.live = to;
    const W = g.seaWorld;
    g.streamer = to === 'far' ? this.streamer : this.homeStreamer;
    g.ocean.setShoreMap(to === 'far' ? this.shore : this.homeShore, W.half);
    setWaveSea(W.zones);
    g.clearFlotsam?.();
    g.rough?.clear();
    g.seaEvents?.clear(); // (whatever was out there was in the other sea, and so are its birds)
    g.sea = W.zones.seaAt(g.boat.pos.x, g.boat.pos.z, g.sea);
  }

  /** A new voyage: the home sea, nothing under way. */
  reset() {
    this.crossing = null; this.offered = false; this.turned = null; this.bits = null; this.inkT = 0;
    this.port.reset(); this.sable.reset(); this.crew.reset();
    this.useSea('home');
  }

  /**
   * A save loaded (game.continueGame, `v` its voyage): if it is in the far sea, the far sea is made live
   * and the boat put where the voyage left it (or, saved in port, at the far port last docked at), and true is returned. A save from
   * mid-crossing says the sea it left and the edge it left from (far-rules.js voyageAt), so it loads there.
   */
  load(v) {
    const g = this.game;
    this.reset();
    if (g.state.sea !== 'far') return false;
    this.useSea('far');
    const W = this.world, In = FAR.wayIn;
    const D = v ? null : this.islandOf(this.R.last)?.dock;
    const at = v ? W.nearestWater(v.x, v.z, -4) : D || In;
    g.boat.place(at.x, at.z, v ? v.heading : at.heading);
    g.streamer.buildAll(at.x, at.z);
    return true;
  }

  /** Where a voyage saved now says the boat is, and in which sea (mid-crossing: the edge it left). */
  voyageAt() {
    const b = this.game.boat.pos;
    return voyageAt(this.game.state.sea, { x: b.x, z: b.z, heading: this.game.boat.heading }, this.crossing?.at);
  }

  // ------------------------------------------------------------ the edge

  /**
   * Every frame at sea (game.js, with the other spots' checks): at an edge that leads somewhere, and
   * a ship that may cross it, the card, once each time she comes to it. A ship that may not is turned
   * by the current as ever, and the shipwright says why the first time.
   */
  atEdge(busy) {
    const g = this.game, b = g.boat, st = g.state;
    if (!b.atEdge) { this.offered = false; return; }
    if (this.offered || busy || this.crossing || g.mode !== 'sailing') return;
    const to = edgeLeadsTo(this.live, b.pos.x, b.pos.z, g.seaWorld.half);
    if (!to) return;
    this.offered = true;
    if (to === 'far') {
      const why = mayCross({ ship: st.restore?.ship, stores: this.R.stores, restore: st.restore });
      if (why) {
        // (before his ship has sailed with Grandma, the edge is only the edge: nothing to say)
        if (why === 'notYet' || !canSwitch(st.restore)) return;
        if (why === 'stores') g.ui.toast(T.edge.stores, 'warn');
        if (!this.R.told.includes(why)) this.turned = why;
        return;
      }
    }
    this.offer(to);
  }

  /** The edge's card: sail on (the crossing), or not today (the current turns her, as ever). */
  async offer(to) {
    const g = this.game, C = T.edge[to === 'far' ? 'out' : 'home'];
    const choice = await g.ui.showFound({ title: C.title, items: [{ icon: to === 'far' ? 'map' : 'home', text: esc(C.text) }], main: C.main, later: C.later });
    if (choice === 'main' && g.mode === 'sailing' && !this.crossing) this.cross(to);
  }

  /** The pause screen's "Turn for home": out there, at the helm, any time. */
  get canTurnHome() { return this.out && !this.crossing && this.game.mode === 'sailing'; }
  turnHome() { if (this.canTurnHome) this.cross('home', 'turn'); }

  // ------------------------------------------------------------ the crossing

  /**
   * Start the crossing to `to` ('far' | 'home'), `why` it is made ('turn': you chose to; 'stores': the
   * provisions ran out). Nothing of the sea it leaves comes along (Sable, the living sea, a rogue wave),
   * and the voyage is saved at the edge it leaves, so a reload mid-crossing starts there.
   */
  cross(to, why = 'turn') {
    const g = this.game;
    if (this.crossing) return false;
    g.rival?.clearAct();
    g.seaEvents?.clear();
    g.rough?.clear();
    g.ui.setPrompt(null);
    g.ui.warning(null); g.warn = null;
    this.crossing = new Crossing(g, this, to, why);
    g.mode = 'crossing';
    g.saveVoyage();
    return true;
  }

  /** The crossing's scene is over (far-crossing.js): out, at the helm at the way in; home, at Port Haven's quay. */
  async arrive(C) {
    const g = this.game, st = g.state, R = this.R;
    if (C.to === 'far') {
      this.crossing = null;
      st.sea = 'far';
      R.open = true;
      R.trips++;
      R.stores = afterCrossing(R.stores); // (the crossing's days, taken only now: a save mid-crossing still has them)
      g.mode = 'sailing';
      g.dockCooldown = 4;
      g.saveVoyage();
      return;
    }
    // home: the voyage ends as far-rules.js says (at Port Haven, the gold in the hold kept), at dusk if it can
    const end = voyageEnds(C.why === 'stores' ? 'stores' : 'turn', R);
    await g.ui.fade(1, 0.9);
    this.crossing = null;
    this.useSea('home');
    st.sea = 'home';
    if (C.why === 'stores') g.home?.note('far:stores'); // (Grandma hears of it on the porch: home-news.js)
    const port = this.endsAt(end);
    g.placeAtDock(port);
    g.arriveAtPort(port);
    g.ui.fade(0, 1.2);
  }

  // ------------------------------------------------------------ out there

  /**
   * Every frame (game.js): out there at the helm, the provisions go by the day. The crew say so as each
   * day goes; when they are gone, the crew turn her for home themselves.
   */
  update(dt) {
    const g = this.game, R = this.R;
    if (!this.out || this.crossing || g.mode !== 'sailing') return;
    const was = daysLeft(R.stores);
    R.stores = useStores(R.stores, dt);
    const now = daysLeft(R.stores);
    this.inkWake(dt);
    this.port.update();
    this.crew.update(dt);
    if (storesOut(R.stores)) {
      g.ui.toast(T.sea.out, 'warn');
      this.cross('home', 'stores');
    } else if (now < was && now > 0) g.ui.toast(now === 1 ? T.sea.day : fillFar(T.sea.days, { n: now }), now === 1 ? 'warn' : 'info');
  }

  /** The warning the helm shows out there, if any (game.js): stores low; the far edges' current. */
  get warn() {
    if (!this.out || this.crossing) return null;
    if (this.R.stores < 1) return T.sea.low;
    const b = this.game.boat;
    if (b.atEdge && !edgeLeadsTo('far', b.pos.x, b.pos.z, this.world.half)) return T.sea.edge;
    return null;
  }

  /** Far island I pencilled in with nothing said (landed on, docked at, come to at). */
  markSeen(I) { if (!this.seen(I)) { this.R.seen.push(recordKey('far', I)); this.game.ui.map.dirty = true; } }

  /** Has far port I been docked at (so the chart has it as a port)? And is it the last that was? */
  found(I) { return portFound(this.R, I); }
  lastAt(I) { return this.R.last === recordKey('far', I); }

  /** Has far island I been seen? */
  seen(I) { return this.R.seen.includes(recordKey('far', I)); }

  /**
   * A far island seen for the first time (sailed near, or caught in the spyglass): pencilled in (`seen`,
   * kept the moment it happens). His last cairn's says so: it has its name already. No gold: the far sea
   * pays in names.
   */
  sight(I, how) {
    if (!this.out || I.isReef || this.seen(I)) return;
    this.R.seen.push(recordKey('far', I));
    if (I.port) this.port.sighted();
    this.game.ui.banner(this.label(I), (I.hisCairn && T.cairn.banner) || (I.port && wordsOf(I).banner) || how || '');
    this.game.audio.play('discover');
    this.crew.sighted(I);
    this.game.saveVoyage();
  }

  /** Every so often at the helm out there: the islands near enough to be seen (as discovery is at home). */
  look(x, z, spyglass) {
    if (!this.out) return;
    for (const I of this.world.islands) {
      if (!this.seen(I) && Math.hypot(I.x - x, I.z - z) < I.r + FAR.sight + spyglass * 0.25) this.sight(I);
    }
  }

  /**
   * A wreck out there (game.wreck, before it saves): you come to at the last far port you docked at, or at Port Haven
   * if there is none (far-rules.js voyageEnds), with the chart, the names and what was seen kept. Returns the port.
   */
  wrecked() {
    const g = this.game, end = voyageEnds('wreck', this.R);
    const port = this.endsAt(end);
    if (end.port === 'home') { g.state.sea = 'home'; g.state.savePort = port.id; }
    return port;
  }

  /** The port a voyage's end comes to (far-rules.js voyageEnds): Port Haven, or a far one. */
  endsAt(end) { return (end.port !== 'home' && this.islandOf(end.port)) || this.game.world.home; }

  // ------------------------------------------------------------ the far page, drawn as you go

  /** The far page's grid (far-rules.js FAR_MAP), unpacked from the save the first time it is asked for. */
  mapBits() { return this.bits || (this.bits = unpackMap(this.R.map)); }

  /** Every so often at the helm out there (update): the sea round the boat inked on the far page, and kept at once. */
  inkWake(dt) {
    this.inkT -= dt;
    if (this.inkT > 0) return;
    this.inkT = FAR.map.every;
    const b = this.game.boat.pos;
    if (inkAround(this.mapBits(), b.x, b.z, FAR.map.ink)) {
      this.R.map = packMap(this.bits);
      this.game.ui.map.dirty = true;
    }
  }

  // ------------------------------------------------------------ names

  /** The name far island I has: the one you gave it, his for the one he named (24.5), a port's own, or null until it has one. */
  called(I) { return nameOf(this.R, I) || (I?.hisCairn ? T.cairn.name : I?.port ? I.name : null); }

  /** What far island I is called wherever a name is shown (the banner, ashore, the book): its name, or "Unnamed island". */
  label(I) { return this.called(I) || T.chart.unnamed; }

  /** The far island kept under record key `key` (`far:<id>`: far-rules.js recordKey), or null: the book's and Grandma's, at home. */
  islandOf(key) {
    const m = /^far:(\d+)$/.exec(String(key));
    return m ? this.farWorld().islands[+m[1]] || null : null;
  }

  /** Every name in use, in either sea (far-rules.js namesInUse), his island's and the far ports' too: no suggestion is one, and none may be typed. */
  usedNames() {
    const w = this.game.world;
    return namesInUse(w.islands.map((I) => I.name), Object.values(SECRET_ISLANDS), [NAMES.old, NAMES.new, w.wreck?.name, T.cairn.name, T.harbor.name, T.villages.north.name, T.villages.south.name], this.R.names);
  }

  /**
   * Standing on far island I's beach (ashore.js, as the level comes in): pencilled in if it wasn't, and the
   * naming card if it has no name yet. "Later" leaves it unnamed, and the card comes again next landing.
   * Resolves the name given, or null.
   */
  landed(I) {
    this.markSeen(I);
    return this.offerName(I);
  }

  /** A named island tapped on the far page: in port, the card to change its name; at sea, why not. */
  rename(I) {
    if (!nameOf(this.R, I)) return;
    if (!mayRename(this.game.mode)) { this.game.ui.toast(T.chart.notHere, 'info'); return; }
    this.offerName(I, true);
  }

  /**
   * The naming card for far island I (ui/far-chart.js): three suggestions, your own, or later. `rename`: in port,
   * a new name for one that has one. Resolves the name given, or null.
   */
  async offerName(I, rename = false) {
    const g = this.game, W = this.farWorld(), own = nameOf(this.R, I);
    if (this.naming || !nameable(I, W) || (rename ? !own || !mayRename(g.mode) : own)) return null;
    this.naming = true;
    g.ui.setPrompt(null);
    const used = this.usedNames();
    const why = (text) => {
      const r = giveName(this.R, I, text, used, W);
      return r.why === 'bad' ? fillFar(T.name.bad, { n: FAR.names.most }) : r.why ? T.name.taken : null;
    };
    const name = await g.ui.showNameCard({
      title: rename ? fillFar(T.name.rename, { island: own }) : T.name.title, text: T.name.text,
      suggestions: suggestNames(I, used), value: rename ? own : '', why,
    });
    this.naming = false;
    return name ? this.setName(I, name) : null;
  }

  /**
   * Give far island I the name `text`, if it may have it (far-rules.js giveName), and keep it at once. The last
   * name given finishes the map: its day is kept for the title block, and a banner says so. Returns the name, or null.
   */
  setName(I, text) {
    const g = this.game, W = this.farWorld(), r = giveName(this.R, I, text, this.usedNames(), W);
    if (r.why) return null;
    this.R.names = r.far.names;
    const fin = finishMap(this.R, W, g.state.day);
    if (fin.now) this.R.finished = fin.far.finished;
    g.ui.toast(fillFar(T.name.done, { island: r.name }), 'gold');
    g.audio.play('discover');
    if (fin.now) g.ui.banner(T.map.banner, T.map.bannerSub);
    g.ui.map.dirty = true;
    g.events.emit('name', I, r.name);
    if (g.mode === 'docked') g.savePortState(); else g.saveVoyage();
    return r.name;
  }

  // ------------------------------------------------------------ fitting out

  /** Is the provisions shelf at the Stores here? At Port Haven, once his ship has sailed with Grandma, and at every far port. */
  shelfAt(I) { return !!I && (I === this.game.world.home && canSwitch(this.game.state.restore) || !!this.world?.ports.includes(I)); }

  /** What is in her lockers, in words: "Aboard: 3.5 days" (the Stores). */
  get aboard() {
    const n = Math.round(this.R.stores * 10) / 10;
    return n === 1 ? T.stores.aboardOne : fillFar(T.stores.aboard, { days: n });
  }

  /** Buy up to `days` days of provisions with banked gold (whole days, as the lockers have room for). */
  buy(days) {
    const g = this.game, st = g.state, R = this.R;
    if (!this.shelfAt(g.dockedIsland) || st.restore?.ship !== 'his') return 0;
    const r = buyStores(R.stores, st.banked, days);
    if (!r.bought) return 0;
    R.stores = r.stores; st.banked = r.gold;
    g.audio.play('upgrade');
    g.ui.toast(this.aboard, 'gold');
    g.savePortState();
    return r.bought;
  }

  /** Docked at home: at Port Haven, the shipwright says why the edge turned you, the first time for each reason. */
  docked(I) {
    const g = this.game, why = this.turned;
    if (!why || I !== g.world.home) return;
    this.turned = null;
    if (this.R.told.includes(why)) return;
    this.R.told.push(why);
    g.ui.toast(T.shipwright[why], 'info');
    g.saveVoyage();
  }
}
