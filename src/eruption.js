// The mountain wakes (docs/feature-plan.md, Phase 13): the event itself. So far it is
// only the omens, so that the eruption will be a surprise but not a cheat:
//   - harbor talk at Saltmarsh Harbor about its mountain (a card on the Quest Board);
//   - once Journal IV is found, a low rumble now and then while you are docked there.
// The wisp of cloud on the summit is drawn by sea-saltmarsh.js. Nothing erupts yet: the
// call, the three trips, the fireballs and the moved port are still to come, and will
// run on the rules in eruption-rules.js.
// state.eruption = { stage, trip, you, sable, quests } (see eruption-rules.js); the
// first rumble you feel takes the stage from 'none' to 'omen'.
import { ERUPTION } from './config.js';
import { reached } from './eruption-rules.js';
import { OMENS } from './eruption-text.js';
import { lerp } from './util.js';

const JOURNALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

export class Eruption {
  constructor(game) {
    this.game = game;
    this.timer = null;   // seconds (game time) until the next rumble, while docked at Saltmarsh
    this.rumbles = 0;    // how many this visit
    game.events.on('dock', (I) => this.onDock(I));
    game.events.on('setSail', () => { this.timer = null; });
  }

  get E() { return this.game.state.eruption; }
  /** Saltmarsh Harbor, and Saffron Reach where its town will go. */
  get from() { return this.game.world.islands[ERUPTION.from]; }
  get to() { return this.game.world.islands[ERUPTION.to]; }

  /** The mountain is still only a mountain: the omens show until the call. */
  get quiet() { return !reached(this.E, 'called'); }

  /** The rumbles come once this journal (or a later one) is found. */
  get rumbling() {
    const story = this.game.story, at = JOURNALS.indexOf(ERUPTION.omen.journal);
    return this.quiet && !!story && JOURNALS.slice(at).some((id) => story.has(id));
  }

  onDock(I) {
    this.rumbles = 0;
    this.timer = I.id === ERUPTION.from && this.rumbling ? lerp(...ERUPTION.omen.first, Math.random()) : null;
  }

  update(dt) {
    const g = this.game;
    if (this.timer == null || g.mode !== 'docked' || g.dockedIsland?.id !== ERUPTION.from) return;
    this.timer -= dt;
    if (this.timer <= 0) this.rumble();
  }

  /** The ground rumbles under the harbor: a sound, a line, and the first one is remembered. */
  rumble() {
    const g = this.game;
    g.audio.play('rumble');
    g.ui.toast(OMENS.rumble[this.rumbles % OMENS.rumble.length], 'info');
    this.rumbles++;
    this.timer = lerp(...ERUPTION.omen.every, Math.random());
    if (this.E.stage === 'none') { this.E.stage = 'omen'; g.savePortState(); }
  }

  /** Harbor talk for the Quest Board at `port`: { eyebrow, title, text }, or null. One piece a day, in turn. */
  portNote(port) {
    if (port?.id !== ERUPTION.from || !this.quiet) return null;
    const T = OMENS.talk[((this.game.state.day || 1) - 1) % OMENS.talk.length];
    return { eyebrow: OMENS.eyebrow, title: T.title, text: T.text };
  }
}
