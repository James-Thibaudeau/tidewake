// The living sea's event director (Phase 7). Every few minutes of sailing it
// rolls for something to turn up between the islands (a whale, dolphins, sea
// turtles, a bottle, a castaway on a sandbar, the glowing bloom, an iceberg, a
// waterspout, the ghost ship), places it off the bow quarter in open water, and keeps the Sightings
// log. The northern lights are rolled here too, but they are the sky: they have
// no place on the sea, they are seen once they are bright, and they are the one
// thing that goes ashore with you (the island borrows the sea's sky). One thing at a time: the next roll waits until the last has gone, and
// Captain Sable (rival.js) is delivered through here too, so a meeting with
// the Redwing never lands on top of a whale.
//
// The rules (what can happen where, picking, placing, the log) are in
// sightings.js; the actors are sea-life.js, sea-wonders.js, sea-castaway.js, sea-aurora.js and ghost-ship.js;
// carrying a castaway home is rescue.js; the pen pal's letters (a bottle of their own) pen-pal.js;
// the always-on gulls and fish are sea-ambient.js; the ghost ship's side
// chain is ghost-chain.js; the words are in story-text.js. Seeing a kind for
// the first time starts a report quest (reports.js), and a quest board can ask
// for a sighting (quests.js): inside its circle that kind is all that turns up,
// and the director looks SEARCH.pace times as often.
//
// "Seen" means it came within NEAR metres, or you held it in the spyglass for
// a couple of seconds; a better spyglass reaches further. Each sighting emits
// `sighting` ({ kind, x, z, day }), and the log is written from that event, so
// the crabs under the arch (reports.js) go in the same book.
//
// Past the edge of the chart (Phase 24.9) the same director runs in the far sea: it places things in, and steers them
// by, the sea the boat is in (`world`), and takes its size and its water from it. The kinds whose story is the home
// sea's (EVENTS `home`: the castaway, the ghost ship, the bottle) stay there, so what belongs to them below reads
// game.world, the home sea, as does a board's search circle, which counts for nothing out there. It leaves the far sea
// to Sable's race in to Rowanmouth (far-sable.js), and is cleared whenever the live sea changes (far.js useSea).
//
// The director has a random stream of its own: it never draws from the
// world's. Nothing about a live event is saved; state.sightings (the log, the
// pity counts and the ghost ship's chain) is.
import * as THREE from 'three';
import { WORLD_SEED, AURORA, SEARCH, FAR } from './config.js';
import { mulberry32, wrapAngle, damp } from './util.js';
import { waveHeight } from './waves.js';
import { propMesh } from './props.js';
import { STYLES } from './cosmetics.js';
import { siteBeam } from './quests.js';
import { EVENTS, NEAR, SPY_RANGE, SPY_HOLD, eventWeights, applyBounties, applyPenPal, pickKind, placeEvent, nextRoll, recordSighting, regionAt, turnsUp, whereWords } from './sightings.js';
import { Puffs, Whale, DolphinPod, Turtles } from './sea-life.js';
import { Waterspout, Iceberg, Bloom, Bottle } from './sea-wonders.js';
import { Aurora, auroraWeight, AURORA_WAKE } from './sea-aurora.js';
import { GhostShip } from './ghost-ship.js';
import { Sandbar } from './sea-castaway.js';
import { paintInfo } from './paints.js';
import { GhostChain } from './ghost-chain.js';
import { SeaAmbient } from './sea-ambient.js';
import { SIGHTINGS, BOTTLES, GHOST_LOG } from './story-text.js';
import { FAR_TEXT } from './far-text.js';

const CACHE_LIFE = 240; // seconds the ghost ship's find waits for you
const HEAR = 320;       // sounds from an event carry this far
const WAKE_GLOW = new THREE.Color(0.3, 0.92, 1.05); // the wake's light inside the bloom
const WAKE_AURORA = new THREE.Color(...AURORA_WAKE); // …and under the northern lights
const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class SeaEvents {
  constructor(game) {
    this.game = game;
    this.live = null;    // the event out there now: { kind, actor, seen, spyT }
    this.cache = null;   // what the ghost ship led you to: { x, z, gold, t, mesh }
    this.actors = {};    // built the first time each kind turns up, then kept
    this.puffs = null;
    this.ambient = null;
    this.chain = new GhostChain(game);
    this.timer = 200;
    this.hitCd = 0;      // seconds before the waterspout can batter the hull again
    this.wakeGlow = 0;
    this.wakeColor = WAKE_GLOW; // the colour of whatever lit the wake last
    this.stormy = false;
    this.fineNight = false; // a clear night in the cold north: the lights could come out
    this.dusk = false;      // …and the next roll looks up first
    this.rng = mulberry32(WORLD_SEED * 53 + 7);
    const ev = game.events;
    ev.on('sighting', (e) => this.record(e));
    // nothing follows you into port, onto an island or through a wreck
    for (const name of ['dock', 'farDock', 'wreck', 'respawn']) ev.on(name, () => this.clear());
    // …but the sky does: the northern lights stay up over an island
    ev.on('ashore:enter', () => this.clear(true));
  }

  /** The saved part: the log, how often each kind has missed its roll, and the ghost ship's chain. */
  get S() {
    const st = this.game.state;
    const s = st.sightings && typeof st.sightings === 'object' ? st.sightings : (st.sightings = {});
    s.seen ||= {}; s.miss ||= {};
    if (s.chain === undefined) s.chain = null;
    return s;
  }
  /** Past the edge of the chart, in the far sea? */
  get out() { return !!this.game.far?.out; }
  /** The sea the boat is in: where things are placed, what they steer round, and whose land the birds come from. */
  get world() { return this.game.seaWorld; }
  /** The water at the boat: cold, temperate or tropical, by the size of the sea it is in. */
  get region() { return regionAt(this.game.boat.pos.z, this.world.half); }

  /** The player's sail drive: a little more while dolphins ride the bow wave. */
  get drive() { return this.live?.actor.boost ?? 1; }

  /** A different voyage was loaded or started: drop whatever was live, and start the clock. */
  reset(state) {
    this.syncedState = state;
    this.clear();
    this.fineNight = this.dusk = this.inCircle = false;
    const seen = Object.values(this.S.seen).reduce((n, s) => n + (s.n || 0), 0);
    this.rng = mulberry32((WORLD_SEED * 53 + (state.day || 1) * 7919 + seen * 131 + Math.floor(state.stats?.distance || 0)) | 0);
    // the first one comes a little sooner than the rest
    this.timer = 120 + this.rng() * 120;
  }

  /** Where and when, for the weights. */
  conditions() {
    const g = this.game;
    return { z: g.boat.pos.z, night: g.env.night, weather: g.weather.type, chapter: g.story?.chapter ?? g.state.story?.chapter ?? 0, sea: g.sea, carrying: !!g.rescue?.aboard, half: this.world.half, out: this.out };
  }

  /** Sightings a quest board has asked for, still to be made: [{ kind, x, z, r }]. (Places in the home sea: past the edge there are none.) */
  bounties() {
    if (this.out) return [];
    return (this.game.quests?.active || []).filter((q) => q.type === 'sighting' && q.state === 'active').map((q) => ({ kind: q.kind, ...q.area }));
  }

  /** Is the boat inside a search circle still to be searched? */
  searching() {
    const b = this.game.boat.pos;
    return this.bounties().some((c) => Math.hypot(c.x - b.x, c.z - b.z) <= c.r);
  }

  /** How likely each kind is here and now, with the bounties and the ghost ship's chain counted in. */
  weights() {
    const b = this.game.boat.pos, w = eventWeights(this.conditions());
    const wanted = applyBounties(w, this.bounties(), b.x, b.z);
    w.ghostShip *= this.chain.boost;
    // the pen pal's answer is out there: bottles come more often (pen-pal.js)
    if (this.game.penPal) applyPenPal(w, this.game.penPal.R, this.game.state.day);
    return { w, wanted };
  }

  /** Not while Sable has your attention: the races, the tow, the kraken, or a hail across the water. */
  get blocked() {
    const rv = this.game.rival;
    if (this.game.eruption?.busy) return true; // the mountain's run: nothing else turns up
    return !!rv && (rv.exclusive || (!!rv.act && rv.act.type !== 'waiting'));
  }

  // ------------------------------------------------------------------ update
  /** Every frame at sea, in either (not ashore, not on the title, not in the crossing between them). */
  update(dt, elapsed) {
    const g = this.game;
    if (this.syncedState !== g.state) this.reset(g.state);
    const ctx = this.context();
    this.puffs?.update(dt);
    this.updateCache(dt, elapsed);
    this.hitCd -= dt;
    (this.ambient ||= new SeaAmbient(g.scene, this.sprays())).update(dt, { boat: ctx.boat, world: this.world, night: g.env.night, storm: g.weather.p.storm, wave: g.weather.p.wave, play: ctx.play });
    this.meetSable();
    const ev = this.live;
    this.wakeGlow = damp(this.wakeGlow, ev?.actor.wake || 0, 2, dt);
    if (ev?.actor.wake > 0) this.wakeColor = ev.actor.wakeColor ? WAKE_AURORA : WAKE_GLOW;
    // a storm doesn't last: when one blows up, look for its waterspout soon (once a storm)
    const stormy = g.weather.type === 'storm' && g.weather.p.storm > 0.6;
    if (stormy && !this.stormy) this.timer = Math.min(this.timer, 15 + this.rng() * 25);
    this.stormy = stormy;
    this.lookUp();
    // sailing into a search circle, look soon (once a visit); inside it only what it asks for turns up
    const searching = this.searching();
    if (searching && !this.inCircle) this.timer = Math.min(this.timer, SEARCH.soon[0] + this.rng() * (SEARCH.soon[1] - SEARCH.soon[0]));
    this.inCircle = searching;
    if (ev) { this.run(ev, dt, ctx); return; }
    // sailing time only: not at anchor, in port, or drifting with the sail down
    if (g.mode !== 'sailing' || this.blocked || Math.abs(g.boat.speed) < 2) return;
    // inside a search circle the clock runs SEARCH.pace times as fast
    this.timer -= dt * (searching ? SEARCH.pace : 1);
    if (this.timer <= 0) this.roll();
  }

  /** One frame of the live event: it moves, it is seen or not, and it ends. */
  run(ev, dt, ctx) {
    ev.actor.update(dt, ctx);
    if (!ev.seen && !ev.actor.done && this.sees(ev, dt)) this.witness(ev);
    if (ev.actor.done) this.end();
  }

  /**
   * A clear night in the cold north doesn't last either: when one falls (or
   * you sail up into one), look soon, and that roll looks up first, so the
   * lights are out on most northern night crossings.
   */
  lookUp() {
    const g = this.game, fine = auroraWeight(this.region, g.env.night, g.weather.type) > 0;
    if (fine && !this.fineNight) { this.timer = Math.min(this.timer, 20 + this.rng() * 30); this.dusk = true; }
    this.fineNight = fine;
  }

  /**
   * Every frame ashore. The sea stands still while you are on an island, but
   * the sky doesn't: lights that are out stay out, and on a cold island on a
   * clear night they can begin (the level borrows the sea's sky dome).
   */
  updateAshore(dt) {
    const g = this.game;
    if (g.mode !== 'ashore') return;
    this.lookUp();
    const ev = this.live;
    if (ev) { if (EVENTS[ev.kind].sky) this.run(ev, dt, this.context()); return; }
    if (!this.fineNight || this.blocked) return;
    this.timer -= dt;
    if (this.timer > 0) return;
    // only the sky is rolled here: nothing turns up on a sea nobody is sailing
    const w = this.weights().w;
    for (const k of Object.keys(w)) if (!EVENTS[k].sky) w[k] = 0;
    const kind = pickKind(this.rng, w, this.S.miss);
    this.dusk = false; // (this was the night's look up)
    if (!kind || !this.spawn(kind)) this.timer = 45 + this.rng() * 45;
  }

  /**
   * Captain Sable is delivered by the director: with nothing of theirs live,
   * rival.js is asked whether the Redwing should appear. A meeting at sea
   * waits for the sea to be clear, so whatever is out there is sent on its way.
   * Past the edge they come by themself (far-sable.js), and the same goes for it then.
   */
  meetSable() {
    const g = this.game, rv = g.rival;
    if (this.out) { if (this.blocked) this.live?.actor.leave(); return; }
    if (!rv || rv.act || rv.cool > 0 || g.mode !== 'sailing') return;
    if (rv.spawn(g.boat.pos, !this.live) === 'wait') this.live?.actor.leave();
  }

  /** What an actor is told each frame, and what it can do to the ship and the sea. */
  context() {
    const g = this.game, b = g.boat;
    return {
      boat: { x: b.pos.x, z: b.pos.z, heading: b.heading, speed: g.mode === 'sailing' ? b.speed : 0 },
      sea: this.world, night: g.env.night, weather: g.weather.type, region: this.region, dayT: g.state.dayT,
      lights: (k) => { g.env.aurora = k; }, // the northern lights: the sky's curtains, and the green they put on the water
      play: (name, x, z) => this.play(name, x, z),
      say: (text) => g.ui.toast(text, 'info'),
      bump: (x, z, r, kind, soft) => this.bump(x, z, r, kind, soft),
      knock: (damage, kind) => { if (g.mode === 'sailing') g.damage(damage * (1 - g.upv.keel * 0.5), kind); },
      batter: (x, z, r, damage) => this.batter(x, z, r, damage),
      glow: (x, z, r, k) => g.ocean.uniforms.uBloom.value.set(x, z, r, k),
    };
  }

  /** A sound from out on the water, quieter with distance. */
  play(name, x, z) {
    const b = this.game.boat.pos, v = 1.15 - Math.hypot(x - b.x, z - b.z) / HEAR;
    if (v > 0.05) this.game.audio.play(name, { volume: Math.min(1, v) });
    if (v > 0.05 && name === 'breach') this.game.audio.musicPhrase('whale', Math.min(1, v)); // the score answers a whale
  }

  /**
   * Something solid in the water (ice, a whale): the boat is kept out of it,
   * and a hard knock costs hull, as a rock does (`soft` scales that: a whale
   * gives; 0 is sand, where the boat runs aground and stops with no harm done).
   * Returns false if the boat is clear of it, 'hit' for a hard knock, 'aground'
   * on sand, true for a touch.
   */
  bump(x, z, r, kind, soft = 1) {
    const g = this.game, b = g.boat;
    if (g.mode !== 'sailing') return false;
    let nx = b.pos.x - x, nz = b.pos.z - z;
    const d = Math.hypot(nx, nz) || 1, reach = r + 2.4 * b.sizeScale;
    if (d >= reach) return false;
    nx /= d; nz /= d;
    const into = -(Math.sin(b.heading) * nx + Math.cos(b.heading) * nz) * b.speed;
    b.pos.x += nx * (reach - d); b.pos.z += nz * (reach - d);
    if (soft === 0) {
      if (into <= 0.5) return true;
      b.speed = 0; b.push.set(0, 0);
      return 'aground';
    }
    if (into > 3 && b.hitCooldown <= 0) {
      b.hitCooldown = 0.8;
      b.push.set(nx * into * 0.7, nz * into * 0.7);
      b.speed *= -0.3;
      g.damage((into - 3) * 4.5 * soft * (1 - g.upv.keel * 0.4), kind);
      return 'hit';
    }
    if (into > 0) b.speed *= 0.92;
    return true;
  }

  /** The waterspout: within r of it the hull takes `damage` (less with a better keel) and the boat is thrown clear. */
  batter(x, z, r, damage) {
    const g = this.game, b = g.boat;
    if (g.mode !== 'sailing' || this.hitCd > 0) return;
    let nx = b.pos.x - x, nz = b.pos.z - z;
    const d = Math.hypot(nx, nz) || 1;
    if (d >= r + 2.4 * b.sizeScale) return;
    nx /= d; nz /= d;
    this.hitCd = 1.3;
    b.push.set(nx * 10, nz * 10);
    b.speed *= 0.5;
    g.damage(damage * (1 - g.upv.keel * 0.5), 'spout');
  }

  /** The wake's light: blue while the boat is in the glowing bloom, a little green under the northern lights. (Called by the game after it sets the day's light.) */
  tintWake(color) { if (this.wakeGlow > 0.01) color.lerp(this.wakeColor, this.wakeGlow); }

  roll() {
    const w = this.weights().w;
    // the look at nightfall in the cold north looks up first (lookUp)
    const lights = this.dusk && w.aurora > 0 && this.rng() < AURORA.dusk;
    this.dusk = false;
    const kind = lights ? 'aurora' : pickKind(this.rng, w, this.S.miss);
    // nothing can happen here and now, or there's no room: look again in a minute
    if (!kind || !this.spawn(kind)) this.timer = 45 + this.rng() * 45;
  }

  /** Bring an event on now. Returns false if there's no open water to put it in, or it isn't one of this sea's. */
  spawn(kind, { say = true } = {}) {
    const g = this.game, b = g.boat;
    if (!turnsUp(kind, this.out)) return false;
    if (this.live) this.end();
    const boat = { x: b.pos.x, z: b.pos.z, heading: b.heading, speed: b.speed };
    // (the sky needs no room on the sea)
    const at = EVENTS[kind].sky ? { x: boat.x, z: boat.z, side: 0, dist: 0 } : placeEvent(this.rng, this.world, boat, EVENTS[kind].place);
    if (!at) return false;
    const actor = this.actor(kind);
    // with the chain begun, the ghost ship has somewhere to take you
    actor.start({ at, boat, rng: this.rng, sea: this.world, cove: kind === 'ghostShip' ? this.chain.cove(at) : null });
    this.live = { kind, actor, seen: false, spyT: 0 };
    if (say) g.ui.toast(fill(SIGHTINGS[kind].cue, { side: at.side > 0 ? 'right' : 'left' }), kind === 'waterspout' ? 'warn' : 'info');
    if (kind === 'ghostShip') this.play('ghost', at.x, at.z);
    return true;
  }

  sprays() { return (this.puffs ||= new Puffs(this.game.scene)); }

  actor(kind) {
    const scene = this.game.scene, puffs = this.sprays();
    const make = {
      whale: () => new Whale(scene, puffs), dolphins: () => new DolphinPod(scene, puffs), turtles: () => new Turtles(scene),
      waterspout: () => new Waterspout(scene, puffs), iceberg: () => new Iceberg(scene, puffs), bloom: () => new Bloom(),
      bottle: () => new Bottle(scene), ghostShip: () => new GhostShip(scene), aurora: () => new Aurora(),
      castaway: () => new Sandbar(scene, () => this.game.rescue.whoNext()),
    };
    return (this.actors[kind] ||= make[kind]());
  }

  /** The event has gone: the clock starts for the next one. */
  end() {
    const ev = this.live;
    if (!ev) return;
    this.live = null;
    ev.actor.stop();
    this.game.rescue?.ended(ev.actor); // (anybody left on a sandbar: the fishing boat had them)
    this.game.ocean.uniforms.uBloom.value.w = 0;
    this.game.env.aurora = 0;
    if (ev.actor.cacheAt) { this.dropCache(ev.actor.cacheAt); ev.actor.cacheAt = null; }
    if (ev.actor.ledTo) { this.followed(ev.actor.ledTo); ev.actor.ledTo = null; }
    this.timer = nextRoll(this.rng);
  }

  /** Drop everything at once (port, island, wreck, another voyage). `keepSky`: all but the northern lights. */
  clear(keepSky = false) {
    const sky = keepSky && this.live && EVENTS[this.live.kind].sky;
    if (this.live && !sky) { this.live.actor.stop(); this.game.rescue?.ended(this.live.actor); this.live = null; this.timer = nextRoll(this.rng); }
    this.game.ocean.uniforms.uBloom.value.w = 0;
    if (!sky) this.game.env.aurora = 0; // (the sky lets it down gently: sky.js)
    this.wakeGlow = 0;
    this.puffs?.clear();
    this.ambient?.clear();
    this.removeCache();
  }

  // ----------------------------------------------------------------- seeing
  /** Close enough, or held in the spyglass for long enough. */
  sees(ev, dt) {
    if (EVENTS[ev.kind].sky) return ev.actor.bright; // nobody misses the northern lights
    const g = this.game, b = g.boat.pos, p = ev.actor.pos;
    const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz);
    if (d < (EVENTS[ev.kind].near ?? NEAR)) return true;
    const tier = g.state.upgrades.spyglass || 0;
    if (!g.spyOn || d > SPY_RANGE[tier]) { ev.spyT = 0; return false; }
    const half = (g.cam.fov * Math.PI) / 360 * Math.max(1, g.camera.aspect) * 0.8;
    const off = Math.abs(wrapAngle(Math.atan2(dx, dz) - g.cam.spyYaw));
    ev.spyT = off < half + Math.atan2(ev.actor.size, d) ? ev.spyT + dt : 0;
    return ev.spyT >= SPY_HOLD;
  }

  witness(ev) {
    const g = this.game, p = ev.actor.pos;
    ev.seen = true;
    g.events.emit('sighting', { kind: ev.kind, x: p.x, z: p.z, day: g.state.day || 1 });
  }

  /**
   * "north of Port Haven": the nearest place on your chart. Past the edge, the nearest island you have seen that has
   * a name (yours, his, or a port's), or the way in, whichever is nearer.
   */
  whereWords(x, z) {
    const g = this.game, F = g.far;
    if (!this.out) return whereWords([g.world.home, ...g.world.islands.filter((I) => g.state.discovered.has(I.id))], x, z);
    const named = this.world.islands.filter((I) => F.seen(I) && F.called(I)).map((I) => ({ name: F.label(I), x: I.x, z: I.z, r: I.r }));
    return whereWords([{ name: FAR_TEXT.sea.wayIn, x: FAR.wayIn.x, z: FAR.wayIn.z }, ...named], x, z);
  }

  /** Any sighting goes in the log; the living sea's own also get a banner and a report to make. */
  record(e) {
    const g = this.game, S = this.S;
    const r = recordSighting(S.seen, e.kind, { day: e.day || g.state.day || 1, near: this.whereWords(e.x, e.z) });
    S.miss[e.kind] = 0;
    const T = SIGHTINGS[e.kind];
    if (EVENTS[e.kind] && T) {
      g.audio.play('sighting');
      g.ui.banner(T.name, r.first ? SIGHTINGS.first : fill(SIGHTINGS.again, { n: r.n }));
      if (r.first) setTimeout(() => g.ui.toast(T.tip, 'info'), 1200);
      // the bottle's news is inside it (openBottle), a castaway's is carrying them home (rescue.js); the rest is worth telling as it is
      if (e.kind !== 'bottle' && !EVENTS[e.kind].rescue) g.reports?.start(e.kind, e);
    }
    if (e.kind === 'ghostShip') this.chain.onSighting(r.n);
    if (r.milestone) this.reward(e.kind, r.milestone);
    g.saveVoyage();
  }

  /** A milestone's piece for the wardrobe, shown once the banner has had its moment. */
  async reward(kind, M) {
    const g = this.game, T = SIGHTINGS.rewards[kind];
    // a piece for the wardrobe, or a paint: the paint yard has it from the next port on (paints.js counts the same sightings)
    const item = M.paint ? paintInfo(...M.paint.split(':')) : STYLES.find((s) => s.id === M.cosmetic);
    if (!T || !item || (M.cosmetic && !g.unlockCosmetic(M.cosmetic, 'sighting'))) return;
    await sleep(2600);
    while (g.ui.isStoryOpen || g.ui.isFoundOpen) await sleep(200);
    g.audio.play('treasure');
    await g.ui.showFound({ eyebrow: SIGHTINGS.rewardEyebrow, title: T.title, items: [{ icon: M.paint ? 'sail' : 'needle', name: item.name, text: T.text }], main: 'Wonderful!' });
  }

  // ------------------------------------------------- the ghost ship's leads
  /** You followed her to the island she was making for (ghost-chain.js): the chain moves on. */
  followed(lead) {
    const g = this.game, I = g.world.islands[lead.island];
    if (!I) return;
    this.chain.arrive(lead.island);
    g.ui.toast(fill(GHOST_LOG.fades, { place: I.name }), 'gold');
  }

  dropCache(at) {
    this.removeCache();
    const mesh = new THREE.Group();
    const beam = siteBeam();
    const box = propMesh('chest');
    box.rotation.set(0.25, this.rng() * 6, 0.15);
    mesh.add(beam, box);
    mesh.userData.box = box;
    mesh.position.set(at.x, 0, at.z);
    this.game.scene.add(mesh);
    this.cache = { x: at.x, z: at.z, gold: 110 + Math.floor(this.rng() * 9) * 10, t: CACHE_LIFE, mesh };
  }

  removeCache() {
    if (!this.cache) return;
    this.game.scene.remove(this.cache.mesh);
    this.cache = null;
  }

  updateCache(dt, elapsed) {
    const c = this.cache;
    if (!c) return;
    const b = this.game.boat.pos, box = c.mesh.userData.box;
    box.position.y = waveHeight(c.x, c.z) + 0.1 + Math.sin(elapsed * 1.6) * 0.12;
    box.rotation.y += dt * 0.15;
    c.t -= dt;
    if (c.t <= 0 || Math.hypot(c.x - b.x, c.z - b.z) > 1500) this.removeCache();
  }

  haulCache() {
    const g = this.game, c = this.cache;
    if (!c) return;
    g.state.cargo += c.gold;
    this.removeCache();
    g.audio.play('treasure');
    g.ui.banner(fill(SIGHTINGS.cacheTitle, { gold: c.gold }), SIGHTINGS.cacheSub);
    g.spawnChestRise();
    g.saveVoyage();
  }

  // -------------------------------------------------------------- the bottle
  /** Contextual action while sailing: haul up a bottle, take a castaway aboard, or what the ghost ship left. */
  interaction(x, z, speed) {
    const ev = this.live, c = this.cache, slow = Math.abs(speed) < 7;
    if (ev?.kind === 'castaway') return this.game.rescue?.interaction(ev.actor, x, z, speed) || null;
    if (ev?.kind === 'bottle' && !ev.actor.done && ev.actor.phase === 'bob' && Math.hypot(ev.actor.pos.x - x, ev.actor.pos.z - z) < 13) {
      return slow ? { prompt: SIGHTINGS.bottlePrompt, action: () => this.openBottle() } : { prompt: SIGHTINGS.bottleSlow };
    }
    if (!c || Math.hypot(c.x - x, c.z - z) > 14) return null;
    return slow ? { prompt: SIGHTINGS.cachePrompt, action: () => this.haulCache() } : { prompt: SIGHTINGS.cacheSlow };
  }

  /**
   * What's in the bottle. The first holds a letter to carry to a harbor some
   * way off (a report that never goes stale); after that, turn about, a scrap
   * of chart showing an island you haven't found, and a note from a stranger.
   * While the pen pal's answer is due, the bottle is theirs (pen-pal.js).
   */
  async openBottle() {
    const g = this.game, ev = this.live;
    if (ev?.kind !== 'bottle') return;
    if (!ev.seen) this.witness(ev);
    const at = { x: ev.actor.pos.x, z: ev.actor.pos.z };
    ev.actor.stop();
    this.end();
    g.audio.play('treasure');
    // (an answer from Lanternfall: it doesn't take a turn from the letter, the charts and the notes)
    const pal = g.penPal?.answerNow();
    if (pal) { g.saveVoyage(); await this.showBottle(pal); return; }
    const s = this.S.seen.bottle, n = (s.opened = (s.opened || 0) + 1);
    let page;
    const port = this.letterPort(at), isle = n % 2 === 0 ? this.uncharted(at) : null;
    if (!g.reports.R.bottle && port && g.reports.start('bottle', port.dock)) {
      page = { title: BOTTLES.letter.title, items: [{ icon: 'letters', name: fill(BOTTLES.letter.name, { port: port.name }), text: BOTTLES.letter.text }], main: BOTTLES.letter.main };
    } else if (isle) {
      g.state.discovered.add(isle.id);
      g.state.stats.discoveries = g.state.discovered.size;
      g.revealAround(isle.x, isle.z, isle.r + 160);
      g.events.emit('discover', isle, 'map');
      page = { title: BOTTLES.chart.title, items: [{ icon: 'map', name: isle.name, text: fill(BOTTLES.chart.text, { place: isle.name }) }] };
    } else {
      // the notes come in order (Lanternfall's first: pen-pal.js), and round again
      const N = g.penPal ? g.penPal.nextNote(s.notes || 0, BOTTLES.notes.length) : { index: (s.notes || 0) % BOTTLES.notes.length, notes: (s.notes || 0) + 1 };
      s.notes = N.notes;
      page = { title: BOTTLES.note.title, items: [{ icon: 'scroll', name: BOTTLES.note.name, text: BOTTLES.notes[N.index] }], then: N.then };
    }
    g.saveVoyage();
    await this.showBottle(page);
  }

  /** What was in the bottle, once the sighting's banner has had its moment; then whatever comes of it (`then`). */
  async showBottle({ then, ...page }) {
    const g = this.game;
    await sleep(700);
    while (g.ui.isStoryOpen || g.ui.isFoundOpen) await sleep(200);
    await g.ui.showFound({ eyebrow: BOTTLES.eyebrow, main: 'Wonderful!', ...page });
    then?.();
  }

  /** Who the letter is for: a harbor a fair sail away (the third nearest), so carrying it is a voyage. */
  letterPort(at) {
    const ports = [...this.game.world.ports].sort((a, b) => Math.hypot(a.dock.x - at.x, a.dock.z - at.z) - Math.hypot(b.dock.x - at.x, b.dock.z - at.z));
    return ports[Math.min(2, ports.length - 1)] || null;
  }

  /** The nearest island that isn't on your chart yet. */
  uncharted(at) {
    const g = this.game;
    let best = null, bd = Infinity;
    for (const I of g.world.islands) {
      if (I.port || g.state.discovered.has(I.id)) continue;
      const d = Math.hypot(I.x - at.x, I.z - at.z);
      if (d < bd) { bd = d; best = I; }
    }
    return best;
  }

  // ------------------------------------------------------------------ debug
  /** For `tidewake.debug.sea()`: what's out there, and what could be. */
  debugState() {
    const ev = this.live, b = this.game.boat.pos;
    return {
      live: ev ? { kind: ev.kind, seen: ev.seen, phase: ev.actor.phase, x: Math.round(ev.actor.pos.x), z: Math.round(ev.actor.pos.z), dist: Math.round(Math.hypot(ev.actor.pos.x - b.x, ev.actor.pos.z - b.z)) } : null,
      nextRoll: Math.round(this.timer), blocked: this.blocked, weights: this.weights().w, bounties: this.bounties(),
      cache: this.cache ? { x: Math.round(this.cache.x), z: Math.round(this.cache.z), gold: this.cache.gold } : null,
      seen: JSON.parse(JSON.stringify(this.S.seen)), miss: { ...this.S.miss }, chain: this.S.chain, rescue: this.game.rescue ? { ...this.game.rescue.R } : null,
      penpal: this.game.penPal ? JSON.parse(JSON.stringify(this.game.penPal.R)) : null,
    };
  }
}
