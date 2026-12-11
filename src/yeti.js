// The Yeti at sea and in port (Phase 20.5; the fight is ashore/yeti-rules.js, the
// island's game side ashore/yeti-play.js): the rumour on Frostharbor's board once the
// ice spikes are fitted, the wail you hear at night or in fog near his island (quest or
// no quest, until he's free), the tracker's search circle, his record once he's free
// (`freed`, from yeti-play.js: the stage, the fewest hits, the Sightings card), and the
// hand-in at Frostharbor: the old salt's gold and the Haugen brothers' flag.
//
// The rumour is like a report (reports.js): no side-quest slot, never stale, not lost in
// a wreck, listed and marked on the chart with the story's steps. Freeing him without it
// leaves the old salt waiting all the same: docking at Frostharbor with him free tells it.
// state.yeti = { stage: 'none' | 'heard' | 'freed' | 'told', tries, best } (ashore/yeti-rules.js).
// The flag is earned by the paint yard's rule `yeti` (paints.js) once it's told; Grandma's
// news is 'yeti:freed' (home-news.js); him on his rim at sea is sea-yeti.js (env.yeti).
// The words are yeti-text.js, the card's SIGHTINGS.yeti in story-text.js.
import { YETI } from './config.js';
import { RUMOUR, SEA, FREED, TOLD } from './yeti-text.js';
import { recordSighting } from './sightings.js';
import { keyOf, paintInfo } from './paints.js';
import { bearingDeg, headingOf } from './util.js';

export const PORT = 'Frostharbor';
export const FLAG = 'flag:footprint';
const QUEST = 'yeti';
const ICE_SPIKES = 4;   // the anchor's refit that lands on cold islands (config.js REFITS)
const POINTS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
const dirWord = (dx, dz) => POINTS[Math.round(bearingDeg(headingOf(dx, dz)) / 45) % 8];
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (v[k] ?? m));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const isFree = (stage) => stage === 'freed' || stage === 'told';

export class Yeti {
  constructor(game) {
    this.game = game;
    this.wailT = 3;   // seconds until he wails again, while you're in earshot
    game.events.on('dock', (I) => this.onDock(I));
    game.events.on('respawn', (I) => this.onDock(I));
  }

  get Y() { return this.game.state.yeti; }
  get world() { return this.game.world; }
  /** His island (world.js I.yeti), and Frostharbor. */
  get island() { return (this._island ||= this.world.islands.find((I) => I.yeti) || null); }
  get port() { return (this._port ||= this.world.islands.find((I) => I.port && I.name === PORT) || null); }
  get free() { return isFree(this.Y?.stage); }

  // ------------------------------------------------------------- the board
  /** May the old salt tell you the rumour at `port`? Frostharbor, the ice spikes fitted, not heard yet. */
  offered(port) {
    return !!port && port === this.port && this.Y?.stage === 'none' && (this.game.state.upgrades?.anchor || 0) >= ICE_SPIKES;
  }

  /** The board's card at `port`: { title, label, giver, text, gold, button } or null. */
  card(port) {
    if (!this.offered(port)) return null;
    return { title: RUMOUR.title, label: RUMOUR.label, giver: RUMOUR.giver, text: RUMOUR.board, gold: YETI.gold, button: RUMOUR.take };
  }

  /** Taken off the board: it's a step on the tracker now. */
  take() {
    const g = this.game;
    if (this.Y.stage !== 'none') return;
    this.Y.stage = 'heard';
    g.quests.pin(QUEST);
    g.quests.version++;
    g.audio.play('click');
    g.savePortState();
    g.ui.refreshPort?.();
  }

  /** Harbor talk at Frostharbor: the hunters telling it, until he's free; afterwards, telling yours. */
  portNote(port) {
    if (!port || port !== this.port) return null;
    const st = this.Y?.stage;
    if (st === 'told') return { ...TOLD.talk };
    if ((st === 'none' && this.offered(port)) || st === 'heard') return { ...RUMOUR.talk };
    return null;
  }

  // -------------------------------------------------------------- tracking
  /** The step on the tracker, the journal and the chart: finding him, then telling the old salt. */
  quests() {
    const st = this.Y?.stage;
    if (st !== 'heard' && st !== 'freed') return [];
    return [{ id: QUEST, type: 'story', state: 'active', title: RUMOUR.title, text: st === 'freed' ? FREED.status : RUMOUR.status,
      giver: { name: RUMOUR.giver, role: RUMOUR.giver, label: RUMOUR.label }, reward: { gold: YETI.gold } }];
  }

  /** Where it points: a search circle round his island (not the island itself), or Frostharbor once he's free. */
  target() {
    const I = this.island, P = this.port;
    if (this.free && P) return { x: P.dock.x, z: P.dock.z, label: FREED.status };
    if (!I) return null;
    const S = YETI.search, a = ((I.id * 2.399) % 1) * Math.PI * 2;   // (the circle's middle off to one side, by the island's id: no dice)
    return { x: I.yeti.x + Math.sin(a) * S.off, z: I.yeti.z + Math.cos(a) * S.off, r: S.r, label: RUMOUR.status };
  }

  // ---------------------------------------------------------------- at sea
  /** Every frame at sea in home waters: the wail, at night or in fog, near his island, until he's free. */
  update(dt) {
    const g = this.game, I = this.island;
    if (!I || g.mode !== 'sailing' || this.free) return;
    const b = g.boat.pos, S = YETI.sea, d = Math.hypot(I.yeti.x - b.x, I.yeti.z - b.z);
    if (d > S.hear || !(g.env.night > S.night || (g.weather.p.fog || 0) > S.fog)) { this.wailT = Math.min(this.wailT, 2); return; }
    if ((this.wailT -= dt) > 0) return;
    this.wailT = S.every[0] + Math.random() * (S.every[1] - S.every[0]);
    const near = Math.max(0, Math.min(1, 1 - d / S.hear));
    g.audio.play('yeti-wail', { near, volume: 0.35 + 0.65 * near });
    const F = g.state.story.flags;
    if (!F.yetiWail) { F.yetiWail = true; setTimeout(() => g.ui.toast(fill(SEA.wail, { dir: dirWord(I.yeti.x - b.x, I.yeti.z - b.z) }), 'info'), 1200); }
    else if (!F.yetiNear && d < S.near) { F.yetiNear = true; setTimeout(() => g.ui.toast(SEA.near, 'info'), 1200); }
  }

  /** What sea-yeti.js needs (game.js env.yeti): is he sat on his rim? */
  seaEnv() { return this.free; }

  // ------------------------------------------------------------ the freeing
  /** He's free (ashore/yeti-play.js): kept on the save, with the fewest hits in a try that freed him, and his card. */
  freed(I, hits) {
    const g = this.game, Y = this.Y;
    if (!isFree(Y.stage)) Y.stage = 'freed';
    Y.best = Y.best == null ? hits : Math.min(Y.best, hits);
    const log = g.state.sightings?.seen;
    if (log && !log.yeti) recordSighting(log, 'yeti', { day: g.state.day || 1, near: `on ${I?.name || this.island?.name || ''}` });
    g.quests.version++;
    if (g.quests.Q.pinned === QUEST || !g.quests.Q.pinned) g.quests.pin(QUEST);
    g.events.emit('yeti', Y);
    g.saveVoyage();
  }

  // -------------------------------------------------------------- the hand-in
  async onDock(port) {
    if (!port || port !== this.port || this.Y?.stage !== 'freed') return;
    await this.handIn(port);
  }

  /** The old salt hears it: 250 gold and what they made of it; then the Haugen brothers' flag. */
  async handIn(port) {
    const g = this.game, s = g.state, Y = this.Y;
    Y.stage = 'told';
    s.banked += YETI.gold;
    s.stats.quests = (s.stats.quests || 0) + 1;
    // the flag is the paint yard's (paints.js rule `yeti`): given here with its card, so the yard needn't say so again
    const flag = paintInfo(...FLAG.split(':'));
    if (flag && !s.paints.includes(keyOf(flag))) s.paints.push(keyOf(flag));
    if (g.quests.Q.pinned === QUEST) g.quests.pin('story');
    g.quests.version++;
    g.savePortState();
    g.audio.play('treasure');
    g.events.emit('quest:complete', { id: QUEST, type: 'report', kind: 'yeti', title: RUMOUR.title, reward: { gold: YETI.gold } }, port);
    g.ui.refreshPort?.();
    // let the story's and the shipwright's pop-ups close first
    await sleep(60);
    while (g.ui.isStoryOpen || g.ui.isFoundOpen) await sleep(200);
    await g.ui.showFound({ eyebrow: TOLD.eyebrow, title: TOLD.done, main: TOLD.main, items: [
      { icon: 'book', name: TOLD.pageName, text: TOLD.page },
      { icon: 'coin', name: `${YETI.gold} gold`, text: TOLD.gold },
    ] });
    await g.ui.showFound({ eyebrow: port.name, title: TOLD.flag, main: TOLD.main, items: [
      { icon: 'book', name: TOLD.huntersName, text: TOLD.hunters },
      { icon: 'flag', name: TOLD.flag, text: TOLD.flagText },
    ] });
  }
}
