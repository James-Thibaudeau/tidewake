// The run (docs/feature-plan.md, Phase 13): three trips carrying Saltmarsh's townsfolk
// from its dock to the fishing jetty on Saffron Reach, with the mountain throwing fire.
//   - boarding and landing: alongside under 6 kn, a press of the action and about 4 s
//     held there; nothing is aimed at a boat that is alongside;
//   - the count in the race panel; what you don't carry, Sable does;
//   - fireballs by the rules in eruption-rules.js (aimed volleys with a way out, and
//     strays), drawn by eruption-fire.js; what a hit costs by hull and keel;
//   - the sea (the `ashfall` zone in sea-zones.js) and the sky (the weather held to the
//     trip's) getting worse a trip at a time; the great wave on the last loaded crossing;
//   - the Redwing, half a trip out of step, on a lane of her own across the channel, so
//     you pass in mid-channel each way; on the last trip Sable waits for the harbormaster;
//   - the fade if the hull runs out: no wreck, the trip goes on;
//   - the townsfolk queueing on Saltmarsh's pier and safe on the beach (eruption-folk.js).
// eruption.js starts it, resumes it after a load and finishes it (the beach, the moved port).
// Runtime only: what is saved is state.eruption (stage, trip, you, sable), written with
// the voyage; a load starts the trip being sailed again (atTripStart).
import { ERUPTION } from './config.js';
import { TRIPS, tripFacts, volleyGap, strayGap, volley, stray, hitKind, hitShare, patched, slowestRudder } from './eruption-rules.js';
import { RUN, RESCUE } from './eruption-text.js';
import { EVACUATION } from './rival-text.js';
import { FINAL_CHAPTER } from './rival.js';
import { setAshfall } from './sea-zones.js';
import { Fireballs } from './eruption-fire.js';
import { Folk } from './eruption-folk.js';
import { pointOfSail } from './boat.js';
import { lerp, clamp, damp, wrapAngle, headingOf } from './util.js';

const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (v[k] ?? m));
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// the weather each trip holds (sky.js tints the ash): clear, haze, then ash turning day to dusk
const SKY = [null, 'clear', 'haze', 'ashfall'];
const SABLE_SING = 25;   // seconds of Sable's own theme as the run begins, before the run's cue

export class Run {
  constructor(er) {
    this.er = er;
    this.game = er.game;
    this.fire = new Fireballs(this.game);
    this.folk = new Folk(this.game);   // the townsfolk on the pier and on the beach
    this.ash = 0;     // the ashfall zone's strength and severity, eased (sea-zones.js)
    this.sev = 0;
    this.active = false;
    this.rng = Math.random;   // the run's dice (the test pilot seeds them: debug-eruption.js)
  }

  get E() { return this.game.state.eruption; }
  get A() { return this.er.from; }
  get B() { return this.er.to; }
  get set() { return this.game.rival.R.chapter >= FINAL_CHAPTER ? EVACUATION.friend : EVACUATION.rival; }
  /** The player's boat is held still while townsfolk come aboard or go ashore. */
  get hold() { return !!this.op; }
  get loaded() { return this.aboard > 0; }

  /** How far across the channel (x, z) is: 0 at Saltmarsh's dock, 1 at the jetty. */
  across(x, z) {
    const a = this.A.dock, b = this.B.dock, dx = b.x - a.x, dz = b.z - a.z;
    return ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz);
  }

  // ------------------------------------------------------------------ start
  /** Begin the run (fresh: the Redwing comes in and Sable hails), or take it up again after a load. */
  start(fresh) {
    const g = this.game, E = this.E;
    this.active = true;
    this.aboard = 0;
    this.op = null;
    this.pLanded = E.trip - 1;   // your boatloads finished (put ashore, or pulled out of the water)
    this.sLanded = E.trip - 1;   // Sable's
    this.volleyT = volleyGap(E.trip, this.rng) + 6;
    this.strayT = strayGap(E.trip, this.rng);
    this.passes = {};
    this.said = {};
    this.slid = false;
    this.waveTry = 0;
    this.t = fresh ? 0 : SABLE_SING;
    this.tipped = false;
    this.lastT = 0;
    this.mercy = false;   // after a rescue: nothing truly aimed until you next board or land
    this.panelT = 0;
    this.fire.clear();
    this.sky = null;
    const s = g.rival.showRedwing(0, 0, 0);
    s.speed = 0;
    if (fresh) {
      // the Redwing comes in under full sail from beyond Saltmarsh's dock, on the far side from you
      const D = this.A.dock, b = g.boat.pos, d = Math.hypot(D.x - b.x, D.z - b.z) || 1;
      const P = g.world.nearestWater(D.x + ((D.x - b.x) / d) * 380, D.z + ((D.z - b.z) / d) * 380, -6);
      this.sable = { phase: 'in' };
      this.leg(P, g.rival.mooring(this.A), ERUPTION.sable.empty, 'in');
      g.ui.banner(RUN.title, '');
      g.ui.banner(...RUN.trips[1]);
      g.rival.say(EVACUATION.title, this.set.arrive);
    } else {
      // a voyage loaded mid-run: at the landing you last touched, at the start of the trip
      const D = E.trip === 1 ? this.A.dock : this.B.dock;
      g.boat.place(D.x, D.z, D.heading);
      g.boat.speed = 0;
      g.streamer.buildAll(D.x, D.z);
      const M = g.rival.mooring(this.A);
      this.sable = { phase: 'loadA', t: ERUPTION.sable.board, x: M.x, z: M.z, heading: M.heading };
      g.ui.toast(fill(RUN.resume, { trip: E.trip, trips: TRIPS }), 'info');
    }
    this.placeSable(0);
    this.folk.reset(this);
  }

  stop() {
    this.active = false;
    this.op = null;
    this.fire.clear();
    this.folk.clear();
    this.game.rival?.hideRedwing();
    this.game.ui.setRace?.(null);
  }

  // ----------------------------------------------------------------- update
  update(dt) {
    const g = this.game, E = this.E, b = g.boat.pos, T = tripFacts(E.trip);
    this.t += dt;
    this.fire.update(dt, g.elapsed);
    // the sea and the sky, a trip at a time; the wind held on the channel's beam
    this.ease(dt, 1, T.severity);
    if (this.sky !== SKY[E.trip]) { this.sky = SKY[E.trip]; g.weather.hold(this.sky); }
    const ch = headingOf(this.B.dock.x - this.A.dock.x, this.B.dock.z - this.A.dock.z), w = g.weather;
    w.windAngle += wrapAngle(ch + Math.PI / 2 - w.windAngle) * (1 - Math.exp(-dt / 6));
    this.er.mountain?.setLevel(E.trip);
    if (g.mode !== 'sailing') return;
    this.updateOp(dt);
    this.updateSable(dt);
    this.folk.update(dt, g.elapsed, this);
    this.updateFire(dt);
    this.updateWave(dt);
    this.updateHails();
    this.panelT -= dt;
    if (this.panelT <= 0) { this.panelT = 0.5; this.panel(); }
  }

  /** The ashfall zone's strength towards `to` and its severity towards `sev`, never in a jump (ERUPTION.ash.ease s for the whole way). */
  ease(dt, to, sev) {
    const k = dt / ERUPTION.ash.ease;
    this.ash += clamp(to - this.ash, -k, k);
    this.sev += clamp(sev - this.sev, -k * 3, k * 3);
    setAshfall(this.ash, Math.max(1, this.sev));
  }

  /** The race panel: the trip, the count, and who is aboard. */
  panel() {
    const E = this.E, safe = E.you + E.sable;
    let line = fill(RUN.panel.line, { safe, of: ERUPTION.people, you: E.you, sable: E.sable });
    if (this.aboard) line += ' ' + fill(RUN.panel.aboard, { aboard: this.aboard });
    this.game.ui.setRace({ title: fill(RUN.panel.title, { trip: E.trip, trips: TRIPS }), line });
  }

  // ---------------------------------------------------- boarding and landing
  /** The prompt at either dock: { prompt, action? } or null. */
  interaction(x, z, speed) {
    if (this.op) return { prompt: this.op.kind === 'board' ? RUN.prompts.boarding : RUN.prompts.landing };
    const p = { x, z }, slow = Math.abs(speed) < ERUPTION.board.speed;
    let kind = null;
    if (!this.aboard && this.pLanded < TRIPS && dist(p, this.A.dock) < ERUPTION.dock) kind = 'board';
    else if (this.aboard && dist(p, this.B.dock) < ERUPTION.dock) kind = 'land';
    if (!kind) return null;
    if (!slow) return { prompt: RUN.prompts.tooFast };
    return { prompt: RUN.prompts[kind], action: () => { this.op = { kind, t: ERUPTION.board.hold }; } };
  }

  updateOp(dt) {
    const op = this.op;
    if (!op) return;
    op.t -= dt;
    if (op.t > 0) return;
    this.op = null;
    if (op.kind === 'board') this.boarded(); else this.landed();
  }

  boarded() {
    const g = this.game;
    this.aboard = ERUPTION.carry;
    this.mercy = false;
    g.ui.toast(fill(RUN.boarded, { aboard: this.aboard }), 'gold');
    if (!this.said.loaded) { this.said.loaded = true; g.ui.toast(RUN.loaded, 'info'); }
    g.audio.play('bell', { n: 3, volume: 0.6 });
    this.panel();
  }

  landed() {
    const g = this.game, E = this.E, s = g.state, full = g.boat.maxHealth;
    E.you += this.aboard;
    this.mercy = false;
    g.ui.toast(fill(RUN.landed, { aboard: this.aboard }), 'gold');
    this.aboard = 0;
    // the town's fishermen patch a hull that is under the floor up to it
    const h = patched(s.health, full);
    if (h > s.health) { s.health = h; g.ui.toast(fill(RUN.patch, { hull: Math.round(ERUPTION.patch * 100) }), 'info'); }
    this.tripDone();
  }

  /** One of your boatloads is finished (ashore, or pulled out of the water): on to the next trip. */
  tripDone() {
    const g = this.game, E = this.E;
    this.pLanded++;
    if (this.pLanded < TRIPS) {
      E.trip = this.pLanded + 1;
      g.ui.banner(...RUN.trips[E.trip]);
      this.volleyT = Math.min(this.volleyT, volleyGap(E.trip, this.rng) + 4);
    }
    this.panel();
    g.saveVoyage();
    this.er.checkDone();
  }

  // ------------------------------------------------------------------ Sable
  /** Send the Redwing from `from` to `to` (a mooring: { x, z, heading }) at `speed`, on a lane bowed out to one side. */
  leg(from, to, speed, phase) {
    Object.assign(this.sable, { phase, from: { x: from.x, z: from.z }, to, speed, u: 0, len: Math.max(1, dist(from, to)) });
  }

  /** Where the Redwing is `u` of the way along her leg. */
  laneAt(S, u, out = {}) {
    const dx = S.to.x - S.from.x, dz = S.to.z - S.from.z, L = S.len, bow = ERUPTION.sable.lane * Math.sin(Math.PI * u) * Math.min(1, L / 300);
    out.x = S.from.x + dx * u + (-dz / L) * bow;
    out.z = S.from.z + dz * u + (dx / L) * bow;
    return out;
  }

  updateSable(dt) {
    const g = this.game, S = this.sable, R = ERUPTION.sable;
    // your last boatload is ashore: nobody waits on the Redwing's, she is counted as she comes in behind you
    if (this.pLanded >= TRIPS && this.sLanded < TRIPS && (S.phase === 'toB' || S.phase === 'landB') && (this.lastT = (this.lastT || 0) + dt) >= R.after) this.sableIn();
    if (S.phase === 'in' || S.phase === 'toA' || S.phase === 'toB') {
      S.u = Math.min(1, S.u + (S.speed * dt) / S.len);
      if (S.u >= 1) {
        Object.assign(S, { x: S.to.x, z: S.to.z, heading: S.to.heading, t: R.board, hold: 0 });
        S.phase = S.phase === 'toB' ? (this.sLanded >= TRIPS ? 'done' : 'landB') : 'loadA';
      }
    } else if (S.phase === 'loadA') {
      S.t -= dt;
      const k = this.sLanded + 1;   // the load she is taking
      let go = (S.t <= 0 || this.pLanded >= TRIPS) && this.sLanded < TRIPS && this.pLanded >= k - 1;
      if (go && k === TRIPS) {
        // the last of them: she waits for the harbormaster, until you are loaded and away
        go = this.pLanded >= TRIPS || (this.pLanded === TRIPS - 1 && this.aboard > 0);
        S.hold = go ? S.hold + dt : 0;
        go = go && (S.hold >= R.hold || this.pLanded >= TRIPS);
        if (go) { g.ui.toast(RUN.bellStops, 'info'); this.said.bell = true; }
      }
      if (go) { this.leg(S, g.rival.mooring(this.B), R.loaded, 'toB'); S.load = k; }
    } else if (S.phase === 'landB') {
      S.t -= dt;
      if (S.t <= 0 && !S.counted) {
        if (this.sLanded + 1 >= TRIPS) { this.sableIn(); S.phase = 'done'; return this.placeSable(dt); }
        S.counted = true;
        this.sLanded++;
        this.E.sable += ERUPTION.carry;
        this.panel();
      }
      // back for the next load once you have taken yours aboard
      if (S.counted && this.pLanded + (this.aboard ? 1 : 0) >= this.sLanded) { S.counted = false; this.leg(S, g.rival.mooring(this.A), R.empty, 'toA'); }
    }
    // a fireball clips the Redwing's mainmast, once, in the middle of her last crossing
    if (S.phase === 'toB' && S.load === TRIPS && S.u > 0.45 && !this.said.mast) {
      this.said.mast = true;
      const P = this.laneAt(S, Math.min(1, S.u + (S.speed * 2.2) / S.len));
      this.fire.throw({ x: P.x, z: P.z, t: 2.2, aimed: false }, this.summit, () => {
        const s = g.rival.redwing;
        this.fire.deckFire(s, ERUPTION.deck);
        g.audio.play('hullhit', { volume: clamp(1.2 - dist(s.pos, g.boat.pos) / 500, 0.15, 1) });
        g.ui.toast(RUN.mast, 'warn');
      });
    }
    this.placeSable(dt);
  }

  /** The Redwing's last boatload counted (every one she still had to land), and the run can end. */
  sableIn() {
    const g = this.game;
    this.sable.counted = true;
    this.E.sable += ERUPTION.carry * (TRIPS - this.sLanded);
    this.sLanded = TRIPS;
    this.panel();
    g.ui.toast(RUN.lastOut, 'gold');
    g.rival.say(EVACUATION.title, this.set.out);
    this.er.checkDone();
  }

  /** Put the Redwing where her leg says, heading along it, sails set to the wind. */
  placeSable(dt) {
    const g = this.game, S = this.sable, s = g.rival.ensureRedwing();
    if (!s.group.visible) s.setVisible(true);
    let x = S.x, z = S.z, heading = S.heading ?? 0, speed = 0;
    if (S.from && (S.phase === 'in' || S.phase === 'toA' || S.phase === 'toB')) {
      const P = this.laneAt(S, S.u), Q = this.laneAt(S, Math.min(1, S.u + 0.01), {});
      x = P.x; z = P.z; speed = S.speed;
      heading = S.u < 0.99 ? headingOf(Q.x - P.x, Q.z - P.z) : S.to.heading;
      S.x = x; S.z = z; S.heading = heading;
    }
    if (x == null) return;
    s.pos.x = x; s.pos.z = z;
    s.heading += wrapAngle(heading - s.heading) * (dt ? 1 - Math.exp(-dt * 3) : 1);
    s.speed = damp(s.speed, speed, 1.5, dt || 1);
    s.sailLevel = speed > 0 ? 2 : 0;
    s.relWind = wrapAngle(g.weather.windAngle + Math.PI - s.heading);
    s.efficiency = pointOfSail(s.relWind);
  }

  // ------------------------------------------------------------------ hails
  updateHails() {
    const g = this.game, E = this.E, S = this.sable, b = g.boat.pos, s = g.rival.redwing, set = this.set;
    if (!s) return;
    const mid = this.across(b.x, b.z), near = dist(b, s.pos);
    // passing in mid-channel: a boast on trip 1, a warning on trip 2
    if ((S.phase === 'toA' || S.phase === 'toB') && mid > 0.2 && mid < 0.8 && near < ERUPTION.sable.pass) {
      const key = `${E.trip}:${this.aboard ? 'out' : 'back'}:${S.phase}`, lines = set.pass[E.trip] || [];
      if (!this.passes[key]) {
        this.passes[key] = true;
        const n = (this.passes[E.trip] = (this.passes[E.trip] || 0) + 1) - 1;
        if (lines[n]) g.rival.say(EVACUATION.title, [lines[n]]);
      }
    }
    // the last trip: Sable at the dock, waiting for the harbormaster; then only "Go!"
    if (E.trip === TRIPS && S.phase === 'loadA' && !this.said.harbor && dist(b, this.A.dock) < ERUPTION.alongside) {
      this.said.harbor = true;
      g.rival.say(EVACUATION.title, set.harbor);
    }
    if (E.trip === TRIPS && this.aboard && !this.said.go && mid > 0.12) {
      this.said.go = true;
      if (set.pass[TRIPS]?.[0]) g.rival.say(EVACUATION.title, [set.pass[TRIPS][0]]);
    }
  }

  // ------------------------------------------------------------------- fire
  /** Where fireballs come from: the top of the mountain. */
  get summit() { const A = this.A; return { x: A.x, y: (this.er.mountain?.top ?? A.peak) + 12, z: A.z }; }

  /** Not on land, and not where a boat comes alongside. */
  fair(S) {
    const W = this.game.world;
    return W.heightAt(S.x, S.z) < -1.5 && dist(S, this.A.dock) > ERUPTION.alongside && dist(S, this.B.dock) > ERUPTION.alongside;
  }

  updateFire(dt) {
    const g = this.game, E = this.E, b = g.boat, p = b.pos;
    // nothing while you are alongside, and nothing aimed once your last boatload is ashore
    const alongside = this.op || dist(p, this.A.dock) < ERUPTION.alongside || dist(p, this.B.dock) < ERUPTION.alongside;
    const at = { x: p.x, z: p.z, heading: b.heading, speed: Math.max(0, b.speed) };
    this.strayT -= dt;
    if (this.strayT <= 0) {
      this.strayT = strayGap(E.trip, this.rng);
      if (!alongside) { const S = stray(at, E.trip, this.rng, slowestRudder(), true); if (this.fair(S)) this.throw(S); }
    }
    if (alongside || this.pLanded >= TRIPS) return;
    this.volleyT -= dt;
    if (this.volleyT > 0) return;
    this.volleyT = volleyGap(E.trip, this.rng);
    const V = volley(at, E.trip, this.rng, slowestRudder(), true, this.mercy ? 0 : undefined);
    const shots = V.shots.filter((S) => this.fair(S));
    if (!shots.length) return;
    for (const S of shots) this.throw(S);
    if (!this.tipped) { this.tipped = true; g.ui.toast(RUN.fireTip, 'info'); }
  }

  throw(S) { this.fire.throw(S, this.summit, (shot) => this.landed1(shot)); }

  /** A fireball is in the water: a direct hit, a near miss, or a column of steam. */
  landed1(S) {
    const g = this.game, b = g.boat;
    if (g.mode !== 'sailing') return;
    const d = Math.hypot(b.pos.x - S.x, b.pos.z - S.z), kind = hitKind(d);
    if (!kind) return;
    const share = hitShare(kind, g.state.upgrades.hull || 0, g.upv.keel), amount = share * b.maxHealth;
    this.cost = (this.cost || 0) + share;
    if (kind === 'direct') {
      this.fire.deckFire(b, ERUPTION.deck, () => { if (g.mode === 'sailing') g.ui.toast(RUN.fireOut, 'info'); });
      g.audio.play('hullhit');
    } else {
      // a shove away from it, and spray over the camera
      const k = 5 / Math.max(d, 1);
      b.push.x += (b.pos.x - S.x) * k; b.push.y += (b.pos.z - S.z) * k;
      g.seaEvents?.sprays().splash(b.pos.x, b.pos.z, 12, 4, 7, 0.9);
    }
    g.damage(amount, kind === 'direct' ? 'fire' : 'fireNear');
  }

  // -------------------------------------------------------------- the wave
  /** The flank goes into the sea behind you, once, on the last loaded crossing: one great wave from astern. */
  updateWave(dt) {
    const g = this.game, E = this.E, b = g.boat;
    if (E.trip !== TRIPS || !this.aboard) return;
    if (!this.slid && this.across(b.pos.x, b.pos.z) >= ERUPTION.slide.at) {
      this.slid = true;
      this.waveTry = 3;
      g.ui.banner(...RUN.slide);
      g.audio.play('slide');
      g.rival.say(EVACUATION.title, this.set.wave);
    }
    if (this.waveTry > 0 && !g.rough.wave) {
      // from the mountain's side, whichever way she is heading; a little either way if that run is over land
      const from = headingOf(this.A.x - b.pos.x, this.A.z - b.pos.z), rel = wrapAngle(b.heading - from);
      for (const off of [0, 0.25, -0.25, 0.5, -0.5]) if (g.rough.launch(3, wrapAngle(rel + off), ERUPTION.slide.warn)) { this.waveTry = 0; this.wave = true; return; }
      this.waveTry -= dt;
    }
  }

  // ----------------------------------------------------------------- rescue
  /** The hull has run out: no wreck. Returns true (game.wreck() stops there). */
  rescue() {
    const g = this.game, b = g.boat.pos, s = g.rival.redwing;
    this.op = null;
    this.rescue1 = { loaded: this.aboard > 0, redwing: !!s && dist(s.pos, b) < 450 };
    g.mode = 'wrecking';
    g.wreckT = 0;
    g.rescuing = true;
    g.ui.setPrompt(null);
    g.ui.warning(null);
    g.audio.play('wreck');
    return true;
  }

  /** After the fade: pulled out of the water, and awake on the jetty at Saffron Reach. */
  async rescued() {
    const g = this.game, E = this.E, how = this.rescue1 || {}, D = this.B.dock;
    this.fire.clear();
    this.mercy = true;   // (so a hull at 30% isn't sunk again on the way back for the next boatload)
    if (this.aboard) { E.sable += this.aboard; this.aboard = 0; this.tripDone(); }   // they went with Sable; else the same trip again
    g.boat.place(D.x, D.z, D.heading);
    g.boat.sink = 0; g.boat.speed = 0; g.boat.sailLevel = 0;
    g.state.health = g.boat.maxHealth * ERUPTION.rescue;
    g.streamer.buildAll(D.x, D.z);
    g.cam.yaw = g.boat.heading + Math.PI;
    g.mode = 'sailing';
    g.dockCooldown = 4;
    g.saveVoyage();
    await g.ui.fade(0, 1);
    const art = how.redwing ? 'redwing' : 'boat';
    await g.ui.showStoryCards([
      { art, title: RUN.title, text: RESCUE.fade },
      { art, text: how.redwing ? RESCUE.redwing : RESCUE.fishing },
      { art: 'beach', text: RESCUE.wake },
    ]);
    g.ui.toast(fill(RESCUE.patched, { hull: Math.round(ERUPTION.rescue * 100) }), 'info');
    g.ui.toast(RESCUE.nothingLost, 'info');
    g.rival.say(EVACUATION.title, this.set.rescue);
    this.er.checkDone();
  }

  // ------------------------------------------------------------ the tracker
  /** The tracker's step and where it points: { step, x, z, label }. */
  step() {
    const g = this.game, E = this.E;
    if (this.pLanded >= TRIPS) { const s = g.rival.redwing?.pos || this.B.dock; return { step: RUN.steps.last, x: s.x, z: s.z, label: RUN.lastOut }; }
    if (this.aboard) return { step: E.trip === TRIPS ? RUN.steps.last : RUN.steps.cross, x: this.B.dock.x, z: this.B.dock.z, label: RUN.prompts.land };
    return { step: this.pLanded === 0 ? RUN.steps.board : RUN.steps.back, x: this.A.dock.x, z: this.A.dock.z, label: RUN.prompts.board };
  }

  /** What the score should do: Sable's theme as it begins, then the run's cue, with her theme while the Redwing is near. */
  musicMoment() {
    if (this.t < SABLE_SING) return { kind: 'sable' };
    const s = this.game.rival.redwing;
    return { kind: 'run', trip: this.E.trip, sable: !!s && dist(s.pos, this.game.boat.pos) < 600 };
  }

  /** The seeing, as far as the trip lets you (fog's far plane, after the sky has set it). */
  seeing(far) {
    const T = tripFacts(this.E.trip);
    return T.seeing ? Math.min(far, lerp(far, T.seeing, this.ash)) : far;
  }
}
