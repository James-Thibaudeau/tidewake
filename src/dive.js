// Under the keel, the game's side (Phase 23.6; game.dive): the dive sites of
// the home sea (placeSites in dive-rules.js), charting one as you first sail in
// sight of it, the prompt by its buoy (why not, or "Dive"), over the side and
// back up to the helm, and the diving gear at any shipwright. A site from the
// deck is sea-dive.js, its level ashore/dive.js, the walk ashore/dive-play.js,
// its mark on the chart ui/dive.js; a board's job at one is quests.js. The lip
// of the Deep is closed until Sable's last chapter is done (`open`): nothing on
// the sea, nothing to chart, no prompt.
//
// state.dive = { tier, told, sites: { [id]: { seen, visited, chest, piece, coins } } }
// (dive-rules.js). A site's record is apart from state.ashore, so no island's
// record and nothing that counts islands (honours, the pressed flowers) sees a
// dive: ashore.js keeps it through the island it is handed (`record`).
// A dive isn't saved part way: what you pick up is kept as you find it, and a
// voyage loaded during one is at the helm by the buoy (`voyage.dive`).
import { DIVE, UPGRADES } from './config.js';
import { seaAt } from './sea-zones.js';
import { placeSites, siteOpen, mayDive, nextGear, gearSold, blankSite, nearestIsland, siteNames } from './dive-rules.js';
import { buildDiveLevel } from './ashore/dive.js';
import { SeaDive } from './sea-dive.js';
import { GEAR, SITE, DOWN } from './dive-text.js';

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (v[k] ?? m));
const LOOK = 0.4;      // seconds between looks round for a site to chart
const WHY = { speed: 'slow', rough: 'rough', dark: 'dark', gear: 'gear' }; // mayDive's reasons, as SITE says them

export class Dive {
  constructor(game) {
    this.game = game;
    // (placed in the world as it was first laid out, before the mountain behind Saltmarsh can move anything)
    this.sites = placeSites(game.world);
    this.isles = Object.fromEntries(this.sites.map((s) => [s.id, nearestIsland(game.world, s).id]));
    this.art = new SeaDive(game.scene);
    this.lookT = 0;
    this.intro = false;   // this call at port is the first with the gear's card in the grid
    game.events.on('setSail', () => { this.intro = false; });
  }

  get D() { return this.game.state.dive; }
  /** The gear owned (0-3). */
  get tier() { return this.D.tier; }
  /** Is somebody under water (the game's own dive, or debug's)? */
  get down() { const A = this.game.ashore; return !!(A?.active && A.level?.dive); }
  site(id) { return this.sites.find((s) => s.id === id) || null; }

  /** What each site is called, by id ("the wreck off Gull Rock"): by the islands' names as they are now. */
  get names() {
    const isles = this.game.world.islands;
    return siteNames(this.game.world, this.sites, Object.fromEntries(Object.entries(this.isles).map(([id, i]) => [id, isles[i]])));
  }

  /** The sites that are there to be found yet: all but the lip of the Deep, until Sable's last chapter is done. */
  get open() { const chapter = this.game.state.rival?.chapter; return this.sites.filter((s) => siteOpen(s, chapter)); }

  /** The sites charted so far: [{ site, done }] (done: its chest is open; at the lip, which has none, you were looked at), for the chart. */
  get charted() {
    const eye = !!this.game.state.sightings?.seen?.eye;
    return this.open.filter((s) => this.D.sites[s.id]?.seen).map((site) => ({ site, done: DIVE.kinds[site.kind].bare ? eye : this.D.sites[site.id].chest }));
  }

  // ------------------------------------------------------------- at sea
  /** Each frame at sea. `home`: in the home sea, not on the title (nothing of this shows anywhere else). */
  update(dt, t, home = true) {
    const g = this.game, b = g.boat.pos;
    this.art.update(this.open, this.D.sites, b, t, home);
    if (!home || g.mode !== 'sailing' || (this.lookT -= dt) > 0) return;
    this.lookT = LOOK;
    const s = this.open.find((q) => !this.D.sites[q.id]?.seen && Math.hypot(q.x - b.x, q.z - b.z) < DIVE.sites.sight);
    if (s) this.chart(s);
  }

  /** The first sight of a site: it's on the chart, with a buoy from now on. */
  chart(s) {
    const g = this.game;
    this.record(s.id).seen = true;
    g.ui.toast(SITE.charted, 'gold');
    g.audio.play('discover');
    if (g.quests) g.quests.version++; // (a job's search circle closes on the spot)
    g.saveVoyage();
  }

  /** A site's record in the save, made the first time it is asked for. */
  record(id) { return (this.D.sites[id] ||= blankSite()); }

  /** The sailing prompt by a site: "Dive", or why not. */
  interaction(x, z, speed) {
    const g = this.game, s = this.open.find((q) => Math.hypot(q.x - x, q.z - z) < DIVE.sites.over);
    if (!s) return null;
    const fast = Math.abs(speed) >= DIVE.dive.speed;
    if (!this.tier) {
      // (no gear: where to get some, once)
      if (!fast && !this.D.told.noGear) { this.D.told.noGear = true; g.ui.toast(SITE.noGear, 'info'); }
      return null;
    }
    // (the sea is judged at the site, not under the boat: sites lie right up to the roughest you may dive in,
    // and a few metres the wrong way would refuse you there in any weather)
    const may = mayDive(s, { tier: this.tier, speed, rough: seaAt(s.x, s.z).rough, storm: g.weather.p.storm > 0.5, dark: g.env.night });
    if (may.ok) return { prompt: SITE.prompt, action: () => this.over(s) };
    // (what your hose can't reach is worth saying only to somebody stopping there)
    return may.why === 'gear' && fast ? null : { prompt: SITE[WHY[may.why]] };
  }

  // ----------------------------------------------------- down and back up
  /** Over the side: the site's level, walked under water in the gear you own. */
  over(s) {
    const I = { id: `dive-${s.id}`, name: cap(this.names[s.id]), biome: 'temperate', seed: s.seed, x: s.x, z: s.z, site: s, gear: this.tier, record: this.record(s.id) };
    I.record.seen = true;
    return this.game.ashore.enter(I, { build: buildDiveLevel });
  }

  /** Back at the helm (ashore.js, leave): `gold` found this time, `hauled` up out of air or by the line. */
  surfaced(gold, hauled) {
    const ui = this.game.ui;
    if (hauled) ui.toast(DOWN.hauled, 'info');
    else if (gold > 0) ui.toast(fill(DOWN.surfaced, { n: gold }), 'gold');
  }

  /** A voyage saved during a dive has been loaded: at the helm, by the buoy. */
  reloaded() { this.game.ui.toast(DOWN.reload, 'info'); }

  // -------------------------------------------------------- the shipwright
  /**
   * The gear's card in the shipwright's grid: { tier, tiers, name, cur, next, more, quote, button }.
   * Before the Copper-Clad Hull it is locked: the first tier, and a dead button that says which hull it
   * needs. The first call at port that sells it, the shipwright says a word.
   */
  card() {
    const g = this.game, s = g.state, D = this.D;
    const sold = gearSold(D, s.upgrades);
    if (sold && !D.told.card) { D.told.card = true; this.intro = true; }
    const N = sold ? nextGear(D, s.upgrades) : { tier: 1 }, words = (t) => { const [name, ...more] = GEAR.tiers[t].split(': '); return { name, more: cap(more.join(': ')) }; };
    const next = N && words(N.tier);
    return {
      tier: D.tier, tiers: DIVE.gear.length - 1, name: GEAR.title,
      cur: D.tier ? words(D.tier).name : GEAR.text,
      next: next?.name || null, more: next ? next.more : words(D.tier).more,
      quote: this.intro ? GEAR.shipwright : null,
      button: !sold ? { label: fill(GEAR.needs, { hull: UPGRADES.find((u) => u.key === DIVE.needs.key).tiers[DIVE.needs.lvl].label }), enabled: false }
        : N ? { label: fill(GEAR.buy, { gold: N.cost.toLocaleString('en-US') }), enabled: s.banked >= N.cost } : { label: GEAR.owned, enabled: false },
    };
  }

  /** Buy the next tier, with gold in the bank, in port. */
  buy() {
    const g = this.game, s = g.state, N = nextGear(this.D, s.upgrades);
    if (!N || !g.inPort || s.banked < N.cost) return false;
    s.banked -= N.cost;
    this.D.tier = N.tier;
    g.savePortState();
    g.audio.play('upgrade');
    g.ui.refreshPort?.();
    return true;
  }
}
