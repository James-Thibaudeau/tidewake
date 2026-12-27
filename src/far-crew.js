// His old crew aboard past the edge of the chart, the game's side (Phase 24.8): game.far.crew. Wren calls land the first
// time an island is in sight, and a reef ahead; and each of the six who are aboard has three lines out there, each said
// once: on the crossing, at sea after you have named an island, and at his last cairn. It is all said on the hail banner
// (ui/story.js), and never over somebody else (Sable, the town). It changes nothing: what is seen is far.js's.
//
// Which call and whose line are far-calls.js (pure), the words far-text.js. What is kept is state.far.said: who has said
// which. Reefs called are not kept.
import { callFor, reefCall, relTo, speaker, crewLine } from './far-calls.js';
import { namedCount } from './far-rules.js';
import { CREW_LINES } from './crew-text.js';
import { FAR_TEXT } from './far-text.js';

const FRESH = 6;      // seconds a call waits for somebody else to finish; after that the land is old news
const AFTER_NAME = 9; // seconds at the helm, after naming an island, before one of them has a word about it
const CROSS_FROM = 8; // seconds into the crossing before the first of them speaks
const GAP = 0.6;      // …and between one and the next
const LOOK = 0.4;     // how often reefs are looked for

export class FarCrew {
  constructor(far) {
    this.far = far;
    this.reset();
    // (a name given ashore out there; one changed in port is no news)
    far.game.events.on('name', (I, name) => { if (far.out && far.game.mode !== 'docked') this.named = { name, t: AFTER_NAME }; });
  }

  get game() { return this.far.game; }
  get said() { return this.game.state.far.said; }
  /** Who is aboard, by id, in their order (crew.js). */
  get aboard() { return (this.game.crew?.aboard || []).map((M) => M.id); }
  has(id) { return this.aboard.includes(id); }

  reset() { this.calls = []; this.reefs = new Set(); this.named = null; this.next = 0; this.lookT = 0; this.telling = false; }

  /** `id` says `text`, on the hail banner. */
  say(id, text) { return this.game.ui.hail(CREW_LINES[id].name, [text]); }

  // ------------------------------------------------------------ Wren's calls

  /** Island I seen for the first time (far.js sight): called as soon as nobody else is speaking. */
  sighted(I) { if (this.has('wren') && this.game.mode === 'sailing') this.calls.push({ I, t: FRESH }); }

  /** The smudge on the horizon at the end of the crossing (far-crossing.js). */
  landfall() { this.say('wren', FAR_TEXT.call.ahead); }

  /** Every frame at the helm out there (far.js update). */
  update(dt) {
    const g = this.game, b = g.boat;
    this.lookT -= dt;
    if (this.lookT <= 0) { this.lookT = LOOK; if (this.has('wren')) this.lookout(b); }
    const quiet = !g.ui.isHailing && !g.rival?.exclusive;
    for (const c of this.calls) c.t -= dt;
    this.calls = this.calls.filter((c) => c.t > 0);
    if (quiet && this.calls.length) {
      const c = this.calls.shift();
      this.say('wren', c.text || callFor(relTo(b.pos, b.heading, c.I.x, c.I.z), c.I === this.far.world.harbour));
      return;
    }
    if (this.named && (this.named.t -= dt) <= 0 && quiet) this.word();
  }

  /** A reef ahead, once each. */
  lookout(b) {
    if (b.speed < 1) return;
    for (const R of this.far.world.reefs) {
      if (this.reefs.has(R.id)) continue;
      const text = reefCall(Math.hypot(R.x - b.pos.x, R.z - b.pos.z), relTo(b.pos, b.heading, R.x, R.z));
      if (text) { this.reefs.add(R.id); this.calls.unshift({ text, t: FRESH }); }
    }
  }

  // ------------------------------------------------------------ their lines

  /** One of them on the island you named last. */
  word() {
    const { name } = this.named, n = namedCount(this.game.state.far, this.far.world);
    this.named = null;
    const id = speaker(this.aboard, this.said, 'sea', n.of - n.named);
    if (!id) return;
    this.said.sea.push(id);
    this.say(id, crewLine(id, 'sea', name));
    this.game.saveVoyage();
  }

  /** Every frame of the crossing out (far-crossing.js), `t` seconds in: one after another, done by `end`. Whoever there was no time for says it next time. */
  crossing(t, dt, end) {
    if (t < CROSS_FROM) { this.next = 0; return; }
    if ((this.next -= dt) > 0) return;
    const id = speaker(this.aboard, this.said, 'cross'), text = id && crewLine(id, 'cross');
    if (!id || t + this.game.ui.hailTime([text]) > end + 2) return;
    this.said.cross.push(id);
    this.next = this.game.ui.hailTime([text]) + GAP;
    this.say(id, text);
  }

  /** His page read (ashore/cairn-play.js): each of them on it, one after another, for as long as you are `here()`. */
  async atCairn(here) {
    if (this.telling) return;
    this.telling = true;
    let id;
    while (here() && (id = speaker(this.aboard, this.said, 'cairn'))) {
      this.said.cairn.push(id);
      await this.say(id, crewLine(id, 'cairn'));
    }
    this.telling = false;
    if (this.far.out) this.game.saveVoyage();
  }
}
