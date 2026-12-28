// Report quests: you see something out at sea, and somebody ashore wants to
// hear about it. The crabs that live upside down under the great arch at
// Archway Isle are found here, by sailing through the arch, and a naturalist
// wants them written down. Everything the living sea turns up (sea-events.js)
// has somebody who cares too: a cartographer for whales and turtles, a
// merchant for dolphins, a harbormaster for ice and waterspouts, a naturalist
// for the glowing sea and the northern lights, an old salt for the ghost ship. A letter found in a
// bottle is carried the same way.
//
// state.quests.reports = { [kind]: { state: 'active' | 'done', port, day } }
// A report takes no side-quest slot, like a story step: it is listed and
// marked on the chart with them, and handed in by docking at its port, the
// one nearest to where the thing was seen. Each kind is reported once. News
// of the living sea goes stale after a few days: the report is dropped, and
// the next sighting of that kind starts a new one. The crabs never go stale.
// What is seen past the edge of the chart (24.9) is told at Port Haven, where every voyage ends, and its days
// are counted from the day you are home (newsHome in sightings.js; until then the report's `day` is null).
// Nor does the ridge walk (ashore/ridge.js): standing on Pico Ruivo is news for
// the cartographer, and until it's told nothing in the game points to the walk
// (SECRETS in sightings.js); once it is, the trail is on the chart, the dome on
// the island's peak and the walk in the log.
// The words are REPORTS in story-text.js.
import { REPORTS } from './story-text.js';
import { giversFor } from './quests.js';
import { HEARS, recordSighting, newsLeft, newsWanted, newsHome } from './sightings.js';
import { ARCH } from './sea-arch.js';
import { FAR_TEXT } from './far-text.js';
import { damp } from './util.js';

// What each kind of sighting pays when it's reported, and how many days the
// news keeps (none: it never goes stale). Who hears it is HEARS in sightings.js.
const KINDS = {
  archCrabs: { gold: 120, cosmetic: 'extra:crabPin' },
  whale: { gold: 90, stale: 3 },
  dolphins: { gold: 60, stale: 3 },
  turtles: { gold: 70, stale: 3 },
  bloom: { gold: 80, stale: 3 },
  iceberg: { gold: 100, stale: 3 },
  aurora: { gold: 100, stale: 2 },
  waterspout: { gold: 110, stale: 2 },
  ghostShip: { gold: 150, stale: 3 },
  bottle: { gold: 80 },
  ridge: { gold: 200 },   // the ridge walk, from Pico do Areeiro to Pico Ruivo: more than a sighting, because you walked it
};
const questId = (kind) => `report:${kind}`;
// the clear water between the arch's legs (their collision rocks are 6 wide, in arch units)
const CHANNEL = (ARCH.legX - 6) * ARCH.scale - 1;
const LOOK_UP = -0.42; // the chase camera's pitch while it looks up at the underside

const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class Reports {
  constructor(game) {
    this.game = game;
    this.side = 0;   // which side of the arch the boat was on a moment ago (0: not in the channel)
    this.lookT = 0;  // seconds left of looking up at the crabs
    game.events.on('dock', (I) => this.onDock(I));
    game.events.on('respawn', (I) => this.onDock(I));
  }

  get R() { return this.game.quests.Q.reports; }
  get world() { return this.game.world; }
  /** Archway Isle, once the world has placed its arch. */
  get archIsle() { return (this._arch ||= this.world.islands.find((I) => I.landmark === 'arch' && I.archPos) || null); }

  /** Who hears a report: the port nearest to where the thing was seen. */
  portNear(x, z) {
    let best = this.world.home, bd = Infinity;
    for (const P of this.world.ports) {
      const d = Math.hypot(P.dock.x - x, P.dock.z - z);
      if (d < bd) { bd = d; best = P; }
    }
    return best;
  }

  // ------------------------------------------------------------- sightings
  /** Every frame in the home sea (game.js). */
  update(dt) {
    const g = this.game;
    if (g.mode !== 'sailing') { this.side = 0; return; }
    newsHome(this.R, g.state.day || 1);
    this.dropStale();
    if (this.lookT > 0) {
      // tip the view up at the underside for a moment, then let it settle
      this.lookT -= dt;
      g.cam.pitch = damp(g.cam.pitch, LOOK_UP, 3.5, dt);
      g.cam.lastLook = g.elapsed - 1.2;
    }
    const I = this.archIsle;
    if (!I || this.R.archCrabs) return;
    // Sailing through the arch: crossing the line between its legs, inside the
    // channel, either way. In arch space x runs across the mouth, z along it.
    const P = I.archPos, b = g.boat.pos, dx = b.x - P.x, dz = b.z - P.z;
    const c = Math.cos(P.rot), s = Math.sin(P.rot);
    const across = dx * c - dz * s, along = dx * s + dz * c;
    const side = Math.abs(across) < CHANNEL && Math.abs(along) < 40 ? Math.sign(along) : 0;
    // (not in the middle of a race or a rescue: sail through again afterwards)
    if (side && this.side && side !== this.side && !g.rival?.exclusive) this.sight('archCrabs', P);
    this.side = side;
  }

  /**
   * News worth telling, seen at (x, z): it becomes a report to make, unless
   * this kind is already on its way to a port or has been told before. Seen past
   * the edge, it is for Port Haven, and keeps until you are home.
   * Returns true if a report started.
   */
  start(kind, at) {
    const g = this.game, T = REPORTS[kind], out = !!g.far?.out;
    if (!T || !KINDS[kind] || !newsWanted(this.R[kind], KINDS[kind].stale, out)) return false;
    const port = out ? this.world.home : this.portNear(at.x, at.z);
    const more = Object.values(this.R).some((r) => r.state === 'active' && r.day === null); // (the first of a voyage says that it keeps)
    this.R[kind] = { state: 'active', port: port.id, day: out ? null : g.state.day || 1 };
    g.quests.version++;
    if (out && !more) setTimeout(() => g.ui.toast(FAR_TEXT.sea.news, 'info'), 5600);
    setTimeout(() => g.ui.toast(fill(T.added, { port: port.name }), 'info'), 2400);
    return true;
  }

  /** The crabs, seen for the first time: look up at them, and start the report. */
  sight(kind, at) {
    const g = this.game;
    if (!this.start(kind, at)) return;
    this.lookT = 2.4;
    g.audio.play('click');
    g.ui.toast(REPORTS[kind].sighting, 'gold');
    g.events.emit('sighting', { kind, x: at.x, z: at.z, day: g.state.day || 1 });
    g.saveVoyage();
  }

  /**
   * The end of a walk worth telling about, on island I (the ridge walk's Pico Ruivo, ashore.js):
   * it goes in the log every time, and the first time it's news for somebody ashore.
   */
  walked(kind, I) {
    const g = this.game, T = REPORTS[kind], log = g.seaEvents?.S.seen;
    if (!T) return;
    const r = log ? recordSighting(log, kind, { day: g.state.day || 1, near: `on ${I.name}` }) : { first: true };
    if (this.start(kind, I)) {
      g.audio.play('fanfare');
      g.ui.banner(T.banner, T.bannerSub);
    } else if (!r.first) g.ui.toast(fill(T.again, { n: r.n }), 'info');
    g.saveVoyage();
  }

  /** Days left before a report's news is too old to tell (null: it keeps, or it is from past the edge and you aren't home yet). */
  daysLeft(kind) { return newsLeft(this.R[kind], KINDS[kind]?.stale, this.game.state.day || 1); }

  /** Old news is dropped; the next sighting of that kind starts a fresh report. */
  dropStale() {
    const g = this.game;
    for (const [kind, r] of Object.entries(this.R)) {
      const left = this.daysLeft(kind);
      if (r.state !== 'active' || left == null || left >= 0) continue;
      delete this.R[kind];
      if (g.quests.Q.pinned === questId(kind)) g.quests.pin('story');
      g.quests.version++;
      if (REPORTS[kind]?.stale) g.ui.toast(REPORTS[kind].stale, 'info');
      g.saveVoyage();
    }
  }

  // -------------------------------------------------------------- tracking
  /** Reports still to make, as story-track steps for the tracker, the journal and the chart. */
  quests() {
    const out = [];
    for (const [kind, r] of Object.entries(this.R)) {
      const T = REPORTS[kind], port = this.world.islands[r.port];
      if (r.state !== 'active' || !T || !port || !KINDS[kind]) continue;
      const who = giversFor(port)[HEARS[kind]];
      out.push({ id: questId(kind), type: 'story', state: 'active', kind, title: T.title, text: fill(T.text, { port: port.name }),
        giver: { name: who.name, role: who.role, label: T.label }, reward: { gold: KINDS[kind].gold } });
    }
    return out;
  }

  /** Where a report points: its port. */
  target(q) {
    const r = this.R[q.kind], port = r && this.world.islands[r.port];
    if (!port) return null;
    const left = this.daysLeft(q.kind);
    const fresh = r.day === null ? ` · ${FAR_TEXT.sea.keeps}` : left == null ? '' : left > 0 ? ` · ${left} day${left === 1 ? '' : 's'} before the news is stale` : ' · the news is stale tomorrow';
    return { x: port.dock.x, z: port.dock.z, label: fill(REPORTS[q.kind].status, { port: port.name }) + fresh };
  }

  // --------------------------------------------------------------- hand-in
  async onDock(port) {
    newsHome(this.R, this.game.state.day || 1);
    for (const [kind, r] of Object.entries(this.R)) {
      if (r.state === 'active' && r.port === port.id && REPORTS[kind] && KINDS[kind]) await this.handIn(kind, port);
    }
  }

  /** Somebody hears the news: gold, a keepsake if there is one, and what they made of it. */
  async handIn(kind, port) {
    const g = this.game, s = g.state, T = REPORTS[kind], K = KINDS[kind];
    this.R[kind].state = 'done';
    s.banked += K.gold;
    const keepsake = !!K.cosmetic && g.unlockCosmetic(K.cosmetic, 'quest');
    s.stats.quests = (s.stats.quests || 0) + 1;
    if (g.quests.Q.pinned === questId(kind)) g.quests.pin('story');
    g.quests.version++;
    g.savePortState();
    g.audio.play('treasure');
    g.events.emit('quest:complete', { id: questId(kind), type: 'report', kind, title: T.title, reward: { gold: K.gold } }, port);
    g.ui.refreshPort?.();
    // let the story's and the shipwright's pop-ups close first
    await sleep(60);
    while (g.ui.isStoryOpen || g.ui.isFoundOpen) await sleep(200);
    const vars = { port: port.name, captain: s.profile?.name || 'Captain' };
    const items = [{ icon: 'book', name: T.pageName, text: fill(T.page, vars) }];
    if (keepsake) items.push({ icon: 'needle', name: T.pinName, text: T.pin });
    items.push({ icon: 'coin', name: `${K.gold} gold`, text: T.gold });
    await g.ui.showFound({ eyebrow: fill(T.eyebrow, vars), title: fill(T.done, vars), items, main: T.main || 'Wonderful!' });
  }
}
