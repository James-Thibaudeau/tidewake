// Honours, the game's side (docs/feature-plan.md, Phase 21.2): game.honours. It listens to what the
// game already announces and marks the record to be looked over; the look itself (every rule, once:
// honours-rules.js `look`) happens at most once a frame, every few seconds as a heartbeat (the miles
// sailed have no event), on stepping back aboard, and when the journal opens (check()). What is newly
// earned is entered and saved at once, and its banner waits in a queue of its own until `canShow` says
// nothing is going on (a race, a run, the Yeti's fight, the eruption's trips, a card, a wreck). In port
// the banner would sit under the port's screen, so there it is a toast. The chime is the Sightings log's.
//
// What the save keeps nowhere else is noted here as it happens (state.honours.noted): every port tied up
// at (as first laid out, so the camp counts as Saltmarsh), tying up in a storm, a chest opened after dark.
// Board jobs need no tally: stats.quests is it (21.1).
//
// After a load the first look is quiet (an old save, or a save a later phase has given new honours): entered
// with no day and no banners, counted in `caught`, and told of in one banner the first time you are at the
// helm. Rewards (paints.js, the honours' rule) are given here the moment the count reaches them, once each.
// No game system calls into this; nothing here changes a stat. Rules: honours-rules.js; words: honours-text.js.
import { writeSave } from './save.js';
import { STAMPS, honourFacts, look, score, rewardsDue, nextReward, canShow, listed, honour, normalizeHonours } from './honours-rules.js';
import { HONOUR_TEXT, HONOUR_BANNER } from './honours-text.js';
import { paintInfo } from './paints.js';

const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (v[k] ?? m));
const HEARTBEAT = 5;   // seconds between looks with nothing announced (the distance sailed, a port's cheer)
const NIGHT = 0.5;     // env.night past this is after dark (a chest by lantern light)
// what the game announces that may earn one (the rest is caught by the heartbeat)
const EVENTS = ['setSail', 'discover', 'haul', 'wreck', 'respawn', 'upgrade', 'cosmetic', 'paint', 'outfit', 'pickup', 'sighting',
  'rogue', 'finale', 'restore', 'flower', 'crew', 'quest:complete', 'story:anchor', 'story:chest', 'story:journal', 'story:complete',
  'rival:race', 'rival:complete', 'rival:chapter', 'ashore:enter', 'ashore:leave', 'yeti', 'bench', 'farDock', 'name'];

export class Honours {
  constructor(game) {
    this.game = game;
    this.W = null;         // honourFacts(world), made once
    this.dirty = false;    // something happened: look the record over this frame
    this.quiet = false;    // the next look is the first after a load: enter what's there without banners
    this.unsaved = false;  // earned while the game couldn't save (the title): save when it can
    this.queue = [];       // banners and lines waiting their turn: { title, sub } or { toast }
    this.since = 0;        // seconds since the last look
    const ev = game.events;
    for (const name of EVENTS) ev.on(name, () => this.mark());
    ev.on('dock', (I) => this.onDock(I));
    ev.on('chest', () => this.onChest());
  }

  get state() { return this.game.state; }
  /** The save's record, made good for anything that predates it. */
  get rec() {
    const s = this.state;
    if (!s.honours || !s.honours.got || !Array.isArray(s.honours.fresh)) s.honours = normalizeHonours(s.honours);
    return s.honours;
  }
  /** The world's few facts an honour needs (honours-rules.js honourFacts). */
  get facts() { return (this.W ||= honourFacts(this.game.world, this.game.dive.sites)); }
  /** How many honours count (never the secret): the paint yard's rule reads it (paint-yard.js ctx). */
  get count() { return score(this.rec); }
  /** The page's rows and its head (21.3): what's earned, what's not, what's next. */
  rows() { return listed(this.state, this.facts); }
  next() { return nextReward(this.rec); }
  /** How many were earned since the Honours page was last open (the journal tab's dot). */
  get fresh() { return this.rec.fresh.length; }
  /** The Honours page is open: nothing on it is new any more. */
  seen() {
    const rec = this.rec;
    if (!rec.fresh.length) return;
    rec.fresh.length = 0;
    this.save();
  }

  /** A save was loaded or begun: the first look is quiet, and nothing waiting from before is shown. */
  load() {
    this.queue.length = 0;
    this.quiet = true;
    this.dirty = true;
    this.since = 0;
  }

  mark() { this.dirty = true; }

  /** Something the save keeps nowhere else, the first time it happens. */
  note(key) {
    const N = this.rec.noted;
    if (!(key in N)) N[key] = Math.max(1, Math.floor(this.state.day) || 1);
    this.mark();
  }

  onDock(I) {
    const W = this.facts, id = I.id === W.moved.to ? W.moved.from : I.id; // (the camp is Saltmarsh's port)
    this.note(`port:${id}`);
    if (this.game.weather?.type === 'storm') this.note('storm');
  }

  onChest() {
    if ((this.game.env?.night || 0) > NIGHT) this.note('night');
    else this.mark();
  }

  // -------------------------------------------------------------- the look
  /** Once a frame (game.update): look if anything happened, then show what may be shown. */
  update(dt) {
    const g = this.game;
    if (g.mode === 'title') return;
    if ((this.since += dt) >= HEARTBEAT) this.dirty = true;
    if (this.dirty) this.check();
    else if (this.unsaved) this.save();
    this.show();
  }

  /**
   * Look the record over now: enter what is newly earned, give the rewards it reaches, and save. Loud as you
   * play (banners queued); quiet on the first look after a load. Returns the ids entered. The journal calls
   * this when it opens.
   */
  check() {
    const s = this.state, quiet = this.quiet;
    this.dirty = false; this.quiet = false; this.since = 0;
    void this.rec; // (made good: look() needs a record)
    const add = look(s, this.facts, s.day, quiet);
    if (!quiet) for (const id of add) this.queue.push({ title: fill(HONOUR_BANNER.title, { name: HONOUR_TEXT[id].name }), sub: HONOUR_TEXT[id].line, id, stamp: STAMPS[honour(id).group] });
    const given = this.give();
    if (add.length || given.length || this.unsaved) this.save();
    this.game.ui?.honoursChanged?.(add.length > 0); // (the tab's dot, and the page if it's open)
    return add;
  }

  /** The rewards the count has reached and that aren't yours yet: into the paint yard, each with a line after its banner. */
  give() {
    const s = this.state, out = [];
    for (const R of rewardsDue(this.rec, s.paints || [])) {
      const [kind, id] = R.key.split(':'), p = paintInfo(kind, id);
      if (!p) continue;
      (s.paints ||= []).push(R.key);
      this.queue.push({ toast: `New at the paint yard: ${p.name}` });
      out.push(R.key);
    }
    return out;
  }

  /** Saved the moment it's earned: as the game saves wherever it is (and only what persists, mid-wreck). */
  save() {
    const g = this.game, m = g.mode;
    if (m === 'title' || !g.saveData) { this.unsaved = true; return; }
    this.unsaved = false;
    if (g.inPort) g.savePortState(); // (docked, or walking the town: towns.js)
    else if (m === 'sailing' || m === 'landing' || m === 'ashore') g.saveVoyage();
    else writeSave(g.knowledge()); // (docking, going down: what persists, as wreck() writes it)
  }

  // -------------------------------------------------------------- the banner
  /** What's going on that a banner must wait out (honours-rules.js canShow). */
  ctx() {
    const g = this.game, ui = g.ui, A = g.ashore, F = g.mode === 'ashore' ? A?.level?.fight?.F : null;
    const race = !!g.rival?.racing || (g.mode === 'ashore' && ['countdown', 'racing'].includes(A?.race?.state));
    return {
      mode: g.mode,
      card: !!(ui?.isStoryOpen || ui?.isFoundOpen || ui?.isSightingOpen),
      race,
      run: g.mode === 'ashore' && !!A?.running?.active,
      fight: !!F && (F.state === 'fight' || F.state === 'out'),
      trip: !!g.eruption?.busy,
    };
  }

  /** One at a time, when nothing is going on: an old save's count first (at the helm), then the queue. */
  show() {
    const g = this.game, ui = g.ui, rec = this.rec;
    if (!ui || ui.bannerBusy || !canShow(this.ctx())) return;
    if (rec.caught > 0) {
      if (g.mode !== 'sailing') return; // (the queue waits behind it: rewards it gave come after)
      const n = rec.caught;
      rec.caught = 0;
      ui.banner(n === 1 ? HONOUR_BANNER.caughtOne : fill(HONOUR_BANNER.caught, { n }), '');
      g.audio.play('sighting');
      this.save();
      return;
    }
    const item = this.queue.shift();
    if (!item) return;
    if (item.toast) { ui.toast(item.toast, 'gold'); return; }
    // in port the banner is under the port's screen: a toast goes over it
    if (g.mode === 'docked' || g.towns?.held) ui.toast(item.title, 'gold');
    else ui.banner(item.title, item.sub, item.stamp);
    g.audio.play('sighting');
  }

  // -------------------------------------------------------------- debug.js
  /** Earn one by its proof (the smallest change to the save that earns it), banner and all. */
  earn(id) {
    const h = honour(id);
    if (!h) throw new Error(`No honour "${id}".`);
    if (h.waits) return `${id} waits for ${h.waits}: not in play yet`;
    h.proof(this.state, this.facts);
    this.check();
    return id in this.rec.got ? `${id}: earned (day ${this.rec.got[id]})` : `${id}: its proof did not earn it`;
  }

  /** Empty the record. The next look is quiet, as an old save's is: what the save still proves comes back as one count. */
  reset() {
    this.state.honours = normalizeHonours(null);
    this.load();
    this.save();
  }
}
