// The people of a town as you walk it (Phase 22.4): the game's side of town-people.js (who and where),
// town-crowd.js (how they move), town-lines.js (what each says) and town-folk-art.js (the look). Run by ashore/town-play.js.
//   walking up     a keeper, Grandma or somebody with a line says it once a visit, on the hail banner (ui.hail): a
//                  keeper's two lines go in turn, visit by visit, and never after you have opened their pane.
//                  The old salt's first word and a castaway's thanks are said once and kept (town-record.js)
//   the prompt     "Talk" beside a townsperson says it again (or the next thing the harbor is saying); beside
//                  Sable, and one of his crew, it opens the board, where their card is. (In the far harbour Sable has
//                  no race to offer, and a line a day: they say it themself, far-port.js)
//   harbor talk    the board's own notes (towns.harborTalk), said aloud by whoever `says: 'talk'`
// Nobody is made to listen: nothing stops you, and a line goes as you walk on.
import { PEOPLE, guestsAt, castawaysHome, placePeople, bodiesOf } from '../town-people.js';
import { Crowd } from './town-crowd.js';
import { TownFolk } from './town-folk-art.js';
import { TOWN_TEXT } from '../town-text.js';
import { lineOf } from '../town-lines.js';
import { townKey, townRecord, hasMet, meet } from '../town-record.js';

// between one person's line and the next's; how long a line is stood still for
const GAP = 1.2, HOLD = 3.6;

export class TownPeople {
  constructor(ashore) {
    this.ashore = ashore;
    this.crowd = null;
  }

  get game() { return this.ashore.game; }
  get talk() { return this.game.towns?.harborTalk(this.island) || []; }

  /** Everybody out in the town of level L as you step ashore. */
  enter(L) {
    this.leave();
    const I = L.port;
    if (!I || !PEOPLE[I.name]) return;
    this.island = I; this.level = L; this.port = I.name;
    this.R = townRecord(this.game.state, townKey(I));
    const V = this.game.towns.visit;   // (the town has been laid again under you: the same visit, towns.js relay)
    if (!V) this.R.walked++;
    this.spoke = V?.spoke || new Map();   // who has spoken this visit, and how often
    this.heard = V?.heard || 0;          // …and how many times the harbor's talk has been said
    this.quiet = 0; this.t = 0;
    this.stand();
  }

  stand() {
    const g = this.game, I = this.island, L = this.level;
    this.sable = g.towns.sableIn(I);
    const guests = guestsAt({
      grandma: I === g.world.home, scarf: !!g.home?.H?.gifts?.includes('neck:shawl'), sable: this.sable,
      crew: g.crew?.at(I) || [], castaways: castawaysHome(I.name, g.state.sightings?.rescue),
    });
    this.key = JSON.stringify(guests);
    const { people, errors } = placePeople(L, I.name, guests);
    for (const e of errors) console.warn('town-people.js:', e);
    this.crowd = new Crowd(L, people);
    this.crowd.settle(g.env.night, L.spawn);
    this.bodies();
    this.art = new TownFolk(this.crowd.list, { low: !!L.near?.low });
    this.ashore.scene.add(this.art.group);
    this.art.update(g.camera.position, this.t, L.groundAt);
  }

  /** Who can't be walked through (town-people.js bodiesOf), as they are now: whoever sits by a fire goes there at dusk. */
  bodies() { this.turns = this.crowd.turns; this.level.movers = bodiesOf(this.crowd.list); }

  /** Where everybody out of doors is now. */
  get standing() { return (this.crowd?.list || []).filter((P) => P.now.out).map((P) => P.now); }

  leave() {
    if (!this.crowd) return;
    this.ashore.scene.remove(this.art.group);
    this.art.dispose();
    this.crowd = this.art = null;
    this.game.ui.hush();
  }

  /** After a pane closes: Grandma may have given her shawl away. */
  refresh() {
    if (!this.crowd) return;
    const G = this.crowd.list.find((P) => P.kind === 'grandma'), scarf = !!this.game.home?.H?.gifts?.includes('neck:shawl');
    if (!G || !!G.look.shawl !== scarf) return;
    this.ashore.scene.remove(this.art.group);
    this.art.dispose();
    this.stand();
  }

  /** Is P where your camera can see them? (Nobody comes out or goes in while you watch.) */
  sees(P) {
    const e = this.game.camera.matrixWorld.elements, p = this.game.camera.position, x = P.now.x - p.x, y = P.now.y - p.y, z = P.now.z - p.z, d = Math.hypot(x, y, z) || 1;
    return -(x * e[8] + y * e[9] + z * e[10]) / d > 0.35;
  }

  update(dt, pos) {
    const K = this.crowd, g = this.game;
    if (!K) return;
    this.t += dt;
    K.update(dt, pos, g.env.night, (P) => this.sees(P));
    if (K.turns !== this.turns) this.bodies();
    this.art.update(g.camera.position, this.t, this.level.groundAt);
    this.quiet -= dt;
    if (this.quiet > 0) return;
    const P = K.beside(pos, (Q) => !this.spoke.has(Q.id) && !this.repeats(Q) && this.lineFor(Q));
    if (P) this.speak(P);
  }

  /**
   * (a castaway's thanks are said once ever as you walk up; "Talk" says them again; and one of a
   * pair speaks for both. The harbor's talk is said once each: two people don't tell you the same thing) */
  repeats(P) { return P.kind === 'castaway' ? !!P.with || hasMet(this.R, P.id) : P.says === 'talk' && this.heard >= this.talk.length; }

  lineFor(P) { return lineOf(P, { port: this.port, R: this.R, talk: P.says === 'talk' ? this.talk : [], night: P.now.window, k: this.heard, freed: !!this.game.yeti?.free, quests: this.game.state.eruption?.quests, sable: P.kind === 'sable' ? this.sableLine : null }); }

  /** What Sable has to say on the pier today: only in the far harbour (at home it is on the board, with the rematch). */
  get sableLine() { return this.game.far?.out ? this.game.far.port.sableLine() : null; }

  speak(P) {
    const g = this.game, S = this.lineFor(P);
    if (!S) return;
    const name = g.state.profile?.name || 'Captain', lines = S.lines.map((l) => l.replace(/\{captain\}/g, name));
    this.spoke.set(P.id, (this.spoke.get(P.id) || 0) + 1);
    if (P.says === 'talk') this.heard++;
    if (P.kind === 'sable') g.far.port.greeted();
    if (S.once && meet(this.R, S.once)) g.savePortState();
    this.crowd.hold(P, HOLD);
    this.quiet = GAP + g.ui.hailTime(lines);
    g.ui.hail(S.who, lines, { town: true });
  }

  /** A pane has been opened from place `id`: its keeper says nothing more this visit. */
  opened(id) {
    if (!this.crowd) return;
    this.spoke.set(id, (this.spoke.get(id) || 0) + 1);
    this.quiet = 0;
    this.game.ui.hush();
  }

  /** Is there anything Sable has for you: a line of their own out there, or at home a rematch on the board (past midnight there may not be)? */
  get sableHas() { const g = this.game; return g.far?.out ? !!this.sableLine : !!g.rival.portNotes(this.island).friend; }

  /** The prompt beside whoever you could talk to: { prompt, action }, or null. */
  prompt(pos) {
    const P = this.crowd?.beside(pos, (Q) => (Q.kind === 'sable' && this.sableHas) || Q.kind === 'crew' || (Q.kind === 'castaway' && !Q.with) || (Q.kind === 'folk' && Q.says && this.lineFor(Q)));
    if (!P) return null;
    const board = P.kind === 'crew' || (P.kind === 'sable' && !this.sableLine);
    return { prompt: TOWN_TEXT.talk, action: () => { if (board) this.game.towns.openPlace({ id: P.id, tab: 'quests' }); else this.speak(P); } };
  }
}
