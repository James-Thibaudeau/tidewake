// His old crew (docs/feature-plan.md, Phase 15.3), the game's side. Once the
// restoration opens, Grandma gives you their midwinter cards on the porch
// (home.js asks `cardsDue`, and `deal` hands them over): each is a lead, a mark
// on the chart at their port (ui/chart.js). On that port's Quest Board their card
// is under its own heading (ui/crew.js); meeting them turns their favour into an
// ordinary quest marked `crew` (quests.js runs it: no slot, never stale, never
// lost in a wreck, handed back to them). When it is done they tell you a story
// about him (story cards, and The Crew page in the journal), give you their
// keepsake, and from then on stand on his ship's deck when you sail her; at the
// launch (launch.js) they stand by the ways.
//
// The rules and the save's record are crew-rules.js; the words crew-text.js.
// Nothing here changes a stat or gates the story.
import { Explorer } from './explorer.js';
import { headingOf } from './util.js';
import { dirWord } from './quests.js';
import { CREW, crewById, crewOpen, dealt, found, mendCrew, homePort, favourPlace, handIn, afterText, QUEST, DECK_Y } from './crew-rules.js';
import { CREW_TEXT, CREW_LINES, CREW_PROFILES } from './crew-text.js';
import { SHIP } from './restore-rules.js';
import { STYLES } from './cosmetics.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));

export class Crew {
  constructor(game) {
    this.game = game;
    this.figures = {};     // id -> Explorer, made the first time they're needed
    game.events.on('quest:progress', (q) => this.onProgress(q));
    game.events.on('quest:complete', (q, port) => this.onComplete(q, port));
  }

  get world() { return this.game.world; }
  /** The save's record ({ [id]: 'lead' | 'asked' | 'done' }), mended against the quests. */
  get C() {
    const H = this.game.home.H;
    return mendCrew(H.crew, this.game.state.quests?.active);
  }
  get open() { return crewOpen(this.game.state); }
  /** Has Grandma a bundle of cards for you? (The porch's visit: home.js.) */
  get cardsDue() { return this.open && !dealt(this.C); }
  /** Everyone whose favour you've done, in CREW order. */
  get aboard() { return found(this.C); }

  /** Grandma gives you their cards: every one of them a lead. */
  deal() {
    const C = this.C;
    if (dealt(C)) return false;
    for (const M of CREW) C[M.id] = 'lead';
    this.game.events.emit('crew', 'dealt');
    return true;
  }

  // -------------------------------------------------------------- ports
  port(M) { return homePort(this.world, M); }
  /** The crew whose home is this port, once Grandma has dealt the cards. */
  at(I) {
    const C = this.C;
    return I ? CREW.filter((M) => C[M.id] && this.port(M) === I) : [];
  }
  /** Is there a card waiting at this port (a lead you haven't met)? For the chart's mark. */
  leadAt(I) { return this.at(I).some((M) => this.C[M.id] === 'lead'); }

  /** Their card on the Quest Board: who, what they say, and the button. Null if they aren't here. */
  card(M) {
    const st = this.C[M.id], L = CREW_LINES[M.id];
    if (!st) return null;
    const q = this.game.quests.active.find((x) => x.crew === M.id);
    const vars = q ? this.vars(q) : this.vars(this.draft(M) || {});
    if (st === 'lead') return { M, state: st, title: `${L.name}, ${L.role}`, text: fill(L.meet, vars), button: CREW_TEXT.board.ask };
    if (st === 'asked') return { M, state: st, title: q?.title || L.title, text: fill(q?.known ? L.textKnown : L.text, vars), status: q ? this.game.quests.status(q) : '' };
    return { M, state: st, title: `${L.name}, ${L.role}`, text: afterText(L, this.game.state.dive) };
  }

  /** The words' blanks for a favour: the island's name and which way it lies from their port. */
  vars(q) {
    const w = this.world, P = q.from != null ? w.islands[q.from] : null, I = q.target != null ? w.islands[q.target] : null;
    return { island: I?.name || '', dir: P && I ? dirWord(I.x - P.x, I.z - P.z) : '', port: P?.name || '', captain: this.game.state.profile?.name || 'Captain' };
  }

  /** What their favour would be, asked now (from crew-rules.js favourPlace), without taking it. */
  draft(M) { return favourPlace(this.world, M, this.game.state.discovered); }

  /** You meet them at their port, and say you'll help: their favour is a quest. */
  meet(id) {
    const g = this.game, M = crewById(id), C = this.C, L = CREW_LINES[id];
    if (!M || C[id] !== 'lead' || !g.inPort || g.dockedIsland !== this.port(M)) return false;
    const F = this.draft(M);
    if (!F) return false;
    const day = g.state.day || 1, I = F.target != null ? this.world.islands[F.target] : null;
    const q = {
      id: QUEST(id), crew: id, type: M.type, ...F, state: F.known ? 'ready' : 'active', acceptedDay: day,
      giver: { name: L.name, role: L.role.replace(/^the /, '').replace(/^./, (c) => c.toUpperCase()) }, reward: { gold: 0 },
      title: L.title, item: L.item,
    };
    // a search circle for an island you haven't charted (as a board's chart and retrieve quests have)
    if (I) q.hint = { x: I.x, z: I.z, r: Math.max(320, I.r + 220) };
    q.text = fill(F.known ? L.textKnown : L.text, this.vars(q));
    if (!q.known) delete q.known;
    const Qs = g.quests;
    Qs.Q.active.push(q);
    Qs.Q.done = Qs.Q.done.filter((x) => x !== q.id);
    Qs.pin(q.id);
    Qs.syncHold();
    Qs.version++;
    C[id] = 'asked';
    g.audio.play('click');
    g.ui.toast(q.type === 'deliver' ? `${q.item} loaded aboard` : `${L.name} is counting on you`, 'info');
    g.events.emit('crew', 'asked', id);
    g.savePortState();
    return true;
  }

  // -------------------------------------------------------------- the favours
  /** Where a favour points: back to them once it's ready (quests.js asks first, and falls back on its own). */
  target(q) {
    if (!q.crew || q.state !== 'ready' || q.type === 'deliver') return null;
    const P = this.world.islands[q.from], L = CREW_LINES[q.crew];
    return P?.dock ? { x: P.dock.x, z: P.dock.z, label: fill(CREW_TEXT.back, { name: L.name, port: P.name }) } : null;
  }

  onProgress(q) {
    if (!q?.crew || q.state !== 'ready') return;
    const t = this.target(q);
    if (t) setTimeout(() => this.game.ui.toast(t.label, 'gold'), q.type === 'sighting' ? 3600 : 600);
  }

  /** Their favour is done: their story, their keepsake, and they'll come aboard. */
  async onComplete(q, port) {
    const g = this.game, id = q?.crew, M = crewById(id), C = this.C;
    if (!M || !handIn(q, port?.id)) return;
    C[id] = 'done';
    g.unlockCosmetic(M.keepsake, 'crew');
    g.events.emit('crew', 'done', id);
    g.savePortState();
    await this.tell(id);
  }

  /** Their story on story cards (after any scene the dock plays), then the keepsake. */
  async tell(id) {
    const g = this.game, ui = g.ui, L = CREW_LINES[id], M = crewById(id), port = g.dockedIsland;
    await sleep(60);
    while (ui.isStoryOpen || ui.isFoundOpen) await sleep(200);
    g.audio.play('treasure');
    const art = id === 'pip' ? 'letters' : 'harbor';
    const wasOpen = !ui.el.portScreen?.classList.contains('hidden');
    ui.closePort();
    await ui.showStoryCards([...L.story.map((s) => ({ art, ...s })), { art, title: L.name, text: L.keep }]);
    if (g.inPort && wasOpen) ui.openPort(port, 'quests');
    ui.toast(fill(CREW_TEXT.joined, { name: L.name }), 'gold');
    ui.toast(`${this.keepsakeName(M)} added to your wardrobe`, 'gold');
  }

  keepsakeName(M) { return STYLES.find((s) => s.id === M.keepsake)?.name || M.keepsake; }

  // -------------------------------------------------------------- on his deck
  /** One of the crew on the explorer's rig, in their own clothes. */
  figure(id) {
    let ex = this.figures[id];
    if (!ex) {
      ex = this.figures[id] = new Explorer(CREW_PROFILES[id]);
      ex.setPose('ground');
    }
    return ex;
  }

  /**
   * Every frame: at the launch those you've found stand by the ways beside Grandma; afterwards they
   * stand on his ship's deck whenever you sail her. Anyone else is put away.
   */
  update(dt, time) {
    const g = this.game, st = g.state, shown = new Set();
    if (st && g.mode !== 'title') {
      const crew = this.aboard, sc = g.launch?.scene;
      if (sc?.S) crew.forEach((M, i) => { shown.add(M.id); this.atWays(M, i, sc, dt, time); });
      else if (g.boat.ship === 'his') crew.forEach((M) => { shown.add(M.id); this.onDeck(M, dt, time); });
    }
    for (const [id, ex] of Object.entries(this.figures)) if (!shown.has(id)) ex.root.visible = false;
  }

  onDeck(M, dt, time) {
    const g = this.game, boat = g.boat, k = boat.sizeScale, ex = this.figure(M.id), D = M.deck;
    if (ex.root.parent !== boat.group) boat.group.add(ex.root);
    ex.root.visible = true;
    ex.root.position.set(D.x * k, DECK_Y * k, D.z * k);
    // they look about them, each in their own time
    ex.root.rotation.y = D.face + 0.25 * Math.sin(time * 0.21 + D.x * 3 + D.z);
    ex.update(dt, time, { footSpeed: 0, grounded: true, vy: 0, turn: 0 });
  }

  /** In a row down the side of the ways, behind Grandma, all turned to the ship. */
  atWays(M, i, sc, dt, time) {
    const g = this.game, ex = this.figure(M.id), F = sc.S.frame, I = sc.I;
    if (ex.root.parent !== g.scene) g.scene.add(ex.root);
    const P = F.ship(SHIP.r + 2.6 + (i % 2) * 1.1, 0, SHIP.half + SHIP.bow - 3.4 - i * 1.5), x = I.x + P.x, z = I.z + P.z;
    const C = F.ship(0, 0, SHIP.half - 4 - i * 1.5);
    ex.root.visible = true;
    ex.root.position.set(x, this.world.heightAt(x, z), z);
    ex.root.rotation.y = headingOf(I.x + C.x - x, I.z + C.z - z);
    ex.update(dt, time, { footSpeed: 0, grounded: true, vy: 0, turn: 0 });
  }
}
