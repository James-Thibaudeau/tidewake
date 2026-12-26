// Sable in the far sea (Phase 24.6b: docs/feature-plan.md, "Captain Sable's far harbor"): game.far.sable. Only once
// their story is done (the Deep). The first time, they are waiting off the last island before the harbour, sail up to
// you, and race you in for fun: through the great gate and to the third pier. Won or lost, the town turns out when you
// dock (far-port.js), and from then on the Redwing lies at the third pier whenever you are near.
//
// The ship is rival.js's Redwing and what she is doing is `rival.act`, as at home, so the race holds the helm, hides
// the other prompts and has its music with nothing new: rival.js doesn't run past the edge (game.js), this does.
// Nothing of Sable's own record moves: no wins, no purse, no chapter. What is kept is state.far.raced ('won' | 'lost').
//
//   approach  off the last island: rival.updateApproach, with the hail; the prompt starts the race where you are
//   race      a SeaRace (race.js) round raceIn's course (far-harbour.js); left behind, or a wreck: offered again
//   berth     in to the third pier after it
//   waiting   lying there
import { FAR_TEXT } from './far-text.js';
import { AutoHelm, SeaRace } from './race.js';
import { NO_GO } from './race-course.js';
import { gateOf, meetingPlace, raceIn, redwingBerth, knownWater } from './far-harbour.js';
import { wrapAngle, smoothstep, lerp } from './util.js';

const T = FAR_TEXT.sable;
const SEE = 950;       // the Redwing is there from this near (as at home: rival.js)
const RACE_FROM = 420; // no race from nearer the gate than this
const QUIT = 1100;     // further than the course is long from your next mark: you have sailed off
const NEAR = 120;      // that near the last buoy when it is over, you round up at it too
const ROUND_UP = 3;    // seconds your way comes off her after the last buoy
const COOL = 60;       // seconds before they are out there again after a race sailed off from
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class FarSable {
  constructor(far) {
    this.far = far;
    this.cool = 0;
  }

  get game() { return this.far.game; }
  get rival() { return this.far.game.rival; }
  get R() { return this.game.state.far; }
  get world() { return this.far.world; }

  /** A new voyage, or a save loaded: nothing of theirs is live out here. */
  reset() { this.cool = 0; this.mark = null; if (this.rival?.act) this.rival.clearAct(); }

  /** The helm of the Redwing out here: she knows this water (made the first time she is). */
  helmOf(s) { return (this._helm ||= new AutoHelm(s, knownWater(this.world))); }

  /** Every frame the sea is drawn out there, docked or at the helm (game.js; the crossing has nobody in it). */
  update(dt, elapsed, wind) {
    const V = this.rival, g = this.game;
    if (!V || !this.far.out || this.far.crossing) return;
    this.cool -= dt;
    const act = V.act, b = g.boat.pos;
    if (!act) { if (g.mode === 'sailing' || g.mode === 'docked') this.spawn(b); }
    else if (act.type === 'approach') { if (g.mode === 'sailing') V.updateApproach(dt, wind, act); }
    else if (act.type === 'race') this.updateRace(dt, wind, act);
    else if (act.type === 'berth') this.updateBerth(dt, wind, act);
    else if (act.type === 'waiting' && dist(b, act) > SEE + 350) V.clearAct();
    V.ride(dt, elapsed, wind, true);
  }

  /** Nothing of Sable's going on: at the third pier if they have raced you in, or off the last island to do it. */
  spawn(b) {
    const V = this.rival;
    if (!this.far.port.sableDone) return;
    if (this.R.raced) {
      const m = redwingBerth(this.world.harbour);
      if (dist(b, m) > SEE) return;
      this.moor();
      return;
    }
    if (this.cool > 0 || this.game.mode !== 'sailing') return;
    const at = (this.mark ||= meetingPlace(this.world));
    if (dist(b, at) > SEE) return;
    V.showRedwing(at.x, at.z, at.heading);
    V.redwing.sailLevel = 1;
    this.helmOf(V.redwing).reset();
    V.act = { type: 'approach', enc: { id: 'far', title: T.title, kind: 'far', hail: T.hail, prompt: T.prompt }, helm: this.helmOf(V.redwing), hailed: false, t: 0, home: { x: at.x, z: at.z }, loiter: 0 };
  }

  /** The Redwing at the third pier. */
  moor() {
    const V = this.rival, m = redwingBerth(this.world.harbour);
    V.showRedwing(m.x, m.z, m.heading);
    V.redwing.sailLevel = 0; V.redwing.speed = 0;
    V.act = { type: 'waiting', x: m.x, z: m.z, port: 'far' };
  }

  /** Are they on the third pier of port I today (a line a day: far-port.js)? Then the Redwing lies there, moored now if she wasn't yet (stepping ashore: towns.js). */
  inPort(I) {
    if (I !== this.world.harbour || !this.far.port.sableLine()) return false;
    if (this.rival.act?.type !== 'waiting') this.moor();
    return true;
  }

  /** The race's prompt, while they keep station off your beam (game.js: it gives way to any spot you are at, as at home). */
  interaction(x, z) {
    const V = this.rival, act = V?.act;
    if (act?.type !== 'approach' || !act.hailed || dist(V.redwing.pos, { x, z }) > 130) return null;
    const G = raceIn(this.world, x, z).gates[0];
    if (dist(G, { x, z }) < RACE_FROM) return null;
    return { prompt: T.prompt, action: () => this.start(), hail: true };
  }

  // ------------------------------------------------------------ the race in

  start() {
    const g = this.game, V = this.rival, p = g.boat, W = this.world;
    // from where you are, if both ships have room there, or from where they were waiting
    const clear = [0, 12, -12].every((o) => W.heightAt(p.pos.x + o, p.pos.z + o) < -8 && !W.rockHit(p.pos.x + o, p.pos.z + o, 12)) && this.clearRun(p.pos);
    const at = clear ? p.pos : meetingPlace(W), course = raceIn(W, at.x, at.z);
    const race = new SeaRace(g, V.ensureRedwing(), course, { title: T.title, goal: T.goal, water: knownWater(W), onFinish: (r) => this.finish(r) });
    V.act = { type: 'race', enc: { id: 'far', title: T.title, kind: 'far' }, race };
    g.ui.setPrompt(null);
    race.start();
    return true;
  }

  /** Is the way from `p` to the gate open water, wide enough for two? */
  clearRun(p) {
    const G = raceIn(this.world, p.x, p.z).gates[0], n = dist(p, G), ux = (G.x - p.x) / n, uz = (G.z - p.z) / n;
    for (let d = 0; d < n; d += 20) for (const o of [-14, 0, 14]) if (this.world.heightAt(p.x + ux * d - uz * o, p.z + uz * d + ux * o) > -5) return false;
    return true;
  }

  updateRace(dt, wind, act) {
    const g = this.game, race = act.race;
    if (race.phase === 'countdown') this.fairWind(dt, race.course.start.heading);
    race.update(dt, wind);
    if (this.rival.act !== act) return; // (finished this frame)
    if (race.phase === 'racing' && dist(g.boat.pos, race.playerNext) > Math.max(QUIT, race.total + 300)) { this.rival.clearAct(); this.cool = COOL; }
  }

  /** A race in for fun isn't a mile of tacking: with the wind in your teeth on the line, it comes round to a reach before "Go". */
  fairWind(dt, heading) {
    const w = this.game.weather, off = wrapAngle(heading - (w.windAngle + Math.PI)), least = NO_GO + 0.35;
    if (Math.abs(off) < least) { w.windAngle -= Math.sign(off || 1) * Math.min(least - Math.abs(off), 0.6 * dt); w.windDrift = 0; }
  }

  finish({ won }) {
    const g = this.game, V = this.rival;
    const near = won || dist(g.boat.pos, V.act.race.gates[1]) < NEAR;
    V.act.race.dispose();
    this.R.raced = won ? 'won' : 'lost';
    if (near) g.boat.sailLevel = 0; // (the sail comes down as it went up, for you: the pier is a ship's length or two on)
    g.ui.banner(won ? 'You won!' : 'Sable wins', T.title);
    if (!g.audio.musicPhrase?.(won ? 'sable-won' : 'sable-lost')) g.audio.play(won ? 'treasure' : 'dock');
    V.say(T.title, [won ? T.win : T.lose]);
    V.act = { type: 'berth', near, t: 0, glide: 0 };
    g.cam.lastLook = -10;
    g.saveVoyage();
  }

  // ------------------------------------------------------------ the third pier

  /** After the race: on through the gate to the pier, and in alongside. */
  updateBerth(dt, wind, act) {
    const g = this.game, V = this.rival, s = V.redwing, m = redwingBerth(this.world.harbour), gates = raceIn(this.world, s.pos.x, s.pos.z).gates;
    act.t += dt;
    // (you round up at the buoy too: a fast ship would carry her way on up the beach)
    if (act.near && act.t < ROUND_UP && g.mode === 'sailing' && g.boat.speed > 5) g.boat.speed = Math.max(5, g.boat.speed * Math.exp(-1.6 * dt));
    if (!act.from) {
      const D = gates[1], yaw = gateOf(this.world.harbour).yaw, through = (s.pos.x - gates[0].x) * Math.sin(yaw) + (s.pos.z - gates[0].z) * Math.cos(yaw) < -4;
      const to = through ? D : gates[0];
      s.up.sail = Math.max(1.7, g.upv.sail);
      s.simulate(dt, this.helmOf(s).update(dt, to.x, to.z, wind, through ? { sail: 1, arrive: 8 } : { sail: 2 }), wind, g.seaWorld, s.up);
      if ((through && dist(s.pos, D) < 30) || act.t > 90 || g.mode === 'docked') act.from = { x: s.pos.x, z: s.pos.z, h: s.heading };
      else return;
    }
    act.glide = Math.min(1, act.glide + dt / (g.mode === 'docked' ? 2 : 7));
    const k = smoothstep(0, 1, act.glide);
    s.sailLevel = 0; s.speed = 0;
    s.pos.x = lerp(act.from.x, m.x, k); s.pos.z = lerp(act.from.z, m.z, k);
    s.heading = act.from.h + wrapAngle(m.heading - act.from.h) * k;
    if (act.glide >= 1) this.moor();
  }

  /** Tied up yourself (far.js): a race not sailed goes no further than the pier, and they'll be off the last island another day. */
  docked() {
    const t = this.rival?.act?.type;
    if (t === 'approach' || t === 'race') { this.rival.clearAct(); this.cool = COOL; }
  }
}
