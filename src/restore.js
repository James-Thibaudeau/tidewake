// Restoring grandfather's ship (Phase 10.3), the game's side: the shipwright
// brings it up at Port Haven after the epilogue, then six stages, each paid
// for at Port Haven's shipwright, most with a piece fetched from a landmark's
// vault first (the retrieve mechanic: it waits there while that stage is the
// one being worked on, and is never lost in a wreck). Each stage ends with a
// card in his journal's voice. Tracked like the anchor refit: no side-quest
// slot, always on the tracker. The rules are restore-rules.js, the words
// restore-text.js, and the ship growing on the slipway sea-slipway.js (it reads
// the stage from the islands' `env.restore`, seaEnv() below). Once she is
// raised, the wreck at sea keeps only its rocks, a buoy and a plaque, and the
// walk aboard her is retired (story.js asks `raised`).
//
// Nothing here changes a stat: what you pay for shows on the slipway.
// Once she is finished launch.js takes over: the launch, the sail with Grandma
// and which ship you sail.
import { STAGES, LAST_STAGE, blankRestore, nextStage, needsPiece, raised } from './restore-rules.js';
import { RESTORE } from './restore-text.js';
import { FINAL_CHAPTER } from './story.js';

const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);

export class Restore {
  constructor(game) {
    this.game = game;
    this.heldOver = false; // the dock the epilogue plays at: the shipwright waits for the next one
    game.events.on('story:complete', () => { this.heldOver = true; });
    game.events.on('setSail', () => { this.heldOver = false; });
    game.events.on('dock', (I) => this.onDock(I));
    game.events.on('respawn', (I) => this.onDock(I));
  }

  get world() { return this.game.world; }
  /** The save's record (restore-rules.js). */
  get R() {
    const s = this.game.state;
    return (s.restore ||= blankRestore());
  }
  get stage() { return this.R.stage; }
  get raised() { return raised(this.R); }
  /** The stage being worked on (1-6), or null. */
  get next() { return nextStage(this.R); }
  /** For what lives on the islands (sea-slipway.js, and the wreck site in world.js): the stages paid for. */
  seaEnv() { return this.R.stage; }
  get launch() { return this.game.launch; }

  /** The landmark island whose vault holds a stage's piece. */
  pieceIsland(n) {
    const from = STAGES[n]?.from;
    return from ? this.world.islands.find((I) => I.landmark === from) || null : null;
  }
  vars(n = this.next) {
    const T = RESTORE.stages[n], I = this.pieceIsland(n);
    return { label: lower(T.label), piece: T.piece ? lower(T.piece) : '', vault: T.vault || '', place: I ? I.name.replace(/^The /, 'the ') : '', gold: STAGES[n].cost.toLocaleString('en') };
  }

  // -------------------------------------------------------------- the offer
  async onDock(port) {
    await null; // after the story's own dock pop-ups have started
    const g = this.game, R = this.R;
    if (port !== this.world.home || this.heldOver) return;
    if (!R.open) {
      if ((g.story?.chapter || 0) >= FINAL_CHAPTER) await this.offer();
      return;
    }
    const n = this.next;
    if (n && !needsPiece(R) && g.state.banked < STAGES[n].cost) {
      await this.afterDialogs();
      g.ui.toast(fill(RESTORE.needGold, this.vars(n)), 'warn');
    }
  }

  /** The shipwright brings it up: the quest opens, on the tracker. */
  async offer() {
    const g = this.game, R = this.R;
    if (R.open) return;
    R.open = true;
    g.quests.pin('restore');
    g.quests.version++;
    g.savePortState();
    g.ui.refreshPort?.();
    await this.afterDialogs();
    const O = RESTORE.offer;
    await g.ui.showFound({ eyebrow: O.eyebrow, title: O.title, items: [{ icon: 'hull', name: O.name, text: O.text }], main: O.main });
  }

  // ------------------------------------------------------------- the piece
  /** The stage's piece, if it waits on this island right now (shaped like a retrieve quest for ashore.js). */
  itemsOn(islandId) {
    const n = this.next;
    if (!needsPiece(this.R) || this.pieceIsland(n)?.id !== islandId) return [];
    return [{ id: 'restore', type: 'story', state: 'active', item: RESTORE.stages[n].piece }];
  }

  /** Picked up at the vault: aboard until it goes into her (a wreck doesn't take it). */
  pickUp() {
    const g = this.game, R = this.R, n = this.next;
    if (!n) return;
    R.have = true;
    g.quests.version++;
    g.audio.play('treasure');
    g.ui.banner(RESTORE.stages[n].piece, RESTORE.found);
    g.ui.toast(RESTORE.foundToast, 'info');
    g.events.emit('pickup', { id: 'restore' });
    g.saveVoyage();
  }

  // -------------------------------------------------------------- paying
  /** Why the stage being worked on can't be paid for here and now, or null. */
  blocker() {
    const g = this.game, n = this.next;
    if (!n) return 'none';
    if (needsPiece(this.R)) return 'piece';
    if (g.dockedIsland !== this.world.home) return 'elsewhere';
    if (g.state.banked < STAGES[n].cost) return 'gold';
    return null;
  }

  /** Pay the shipwright for the stage being worked on: she grows on the slipway, and his card is read. */
  async pay() {
    const g = this.game, s = g.state, R = this.R, n = this.next;
    if (this.blocker()) return false;
    s.banked -= STAGES[n].cost;
    R.stage = n;
    R.have = false;
    if (n === LAST_STAGE && g.quests.Q.pinned === 'restore') g.quests.pin('story');
    g.quests.version++;
    g.savePortState();
    g.audio.play('upgrade');
    g.events.emit('restore', n);
    g.ui.refreshPort?.();
    const port = g.dockedIsland;
    g.ui.closePort();
    await g.ui.showStoryCards([RESTORE.cards[n]]);
    if (g.mode === 'docked') g.ui.openPort(port);
    const m = this.next;
    if (m) g.ui.toast(fill(needsPiece(R) ? RESTORE.nextToast : RESTORE.nextToastGold, this.vars(m)), 'info');
    return true;
  }

  /** Let other pop-ups (the story's, the porch's) close first. */
  async afterDialogs() {
    const ui = this.game.ui;
    await sleep(60);
    while (ui.isStoryOpen || ui.isFoundOpen) await sleep(200);
  }

  // ------------------------------------------------------------ tracking
  /** The stage being worked on as a story-track step for the tracker and journal. */
  quests() {
    const n = this.next;
    if (!n) return this.launch?.quests() || [];
    const v = this.vars(n), T = RESTORE.stages[n];
    return [{ id: 'restore', type: 'story', state: 'active', title: fill(RESTORE.questTitle, { label: T.label }),
      text: `${T.ask} ${fill(needsPiece(this.R) ? RESTORE.questFetch : RESTORE.questPay, v)}`,
      giver: { name: RESTORE.giver, role: RESTORE.role, label: fill(RESTORE.stageOf, { n }) }, reward: { gold: 0 } }];
  }

  /** Where it points: the landmark (by the camp, where you drop anchor), or Port Haven's dock. */
  target() {
    const n = this.next;
    if (!n) return this.launch?.target() || null;
    if (needsPiece(this.R)) {
      const I = this.pieceIsland(n);
      const camp = Object.values(this.game.story?.camps || {}).find((c) => c.island === I.id);
      const at = camp?.search || I;
      return { x: at.x, z: at.z, label: fill(RESTORE.targetFetch, this.vars(n)) };
    }
    const D = this.world.home.dock;
    return { x: D.x, z: D.z, label: RESTORE.targetPay };
  }

  // ---------------------------------------------------------- shipwright
  /** The card in every shipwright's grid once it is open: { stage, stages, cur, next, note, button } or null. */
  card() {
    const R = this.R;
    if (!R.open) return null;
    const n = this.next, C = RESTORE.card, why = this.blocker();
    const out = { stage: Math.min(R.stage, LAST_STAGE), stages: LAST_STAGE, cur: R.stage ? RESTORE.stages[Math.min(R.stage, LAST_STAGE)].did : C.onRock, next: null, note: null, button: null };
    if (!n) { out.note = C.done; return this.launch ? this.launch.card(out) : out; }
    out.next = RESTORE.stages[n].label;
    if (why === 'piece') out.button = { label: fill(C.needs, { piece: lower(RESTORE.stages[n].piece) }), enabled: false };
    else if (why === 'elsewhere') out.button = { label: C.elsewhere, enabled: false };
    else out.button = { label: C.pay, cost: STAGES[n].cost, enabled: !why };
    return out;
  }

  // ------------------------------------------------------------- the rock
  /** Where she lay, once raised: the plaque on the rock (story.js hands over the wreck's spot). */
  interaction(x, z, speed) {
    const W = this.world.wreck;
    if (!W || !this.raised || Math.hypot(W.searchPoint.x - x, W.searchPoint.z - z) >= 26) return null;
    const P = RESTORE.plaque;
    if (Math.abs(speed) >= 7) return { prompt: P.slow };
    return { prompt: P.prompt, action: () => this.game.ui.showFound({ eyebrow: P.eyebrow, title: P.title,
      items: [{ icon: 'anchor', name: P.name, text: fill(P.text, { captain: (this.game.state.profile?.name || 'Captain').replace(/[<>&]/g, '') }) }], main: P.main }) };
  }
}
