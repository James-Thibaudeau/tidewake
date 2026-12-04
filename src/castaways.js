// Castaways (Phase 16.2): somebody waving from a sandbar in the middle of the
// sea. This file holds the rules: when one can turn up (castawayWeight in
// sightings.js), who it is (the roster, in order, then a plain fisherman round
// again), where they live, what a rescue pays, the save's record of it, and the
// event itself as a state machine (CastawayEvent): waiting and waving, wading
// out to you, or, if you sail on or it times out, a fishing boat coming for
// them. Nobody is ever left behind. The sandbar's look is sea-castaway.js (which
// extends CastawayEvent); the game's side (the prompt, the passenger on deck,
// the quest, the card at their port) is rescue.js; the words castaway-text.js.
// Pure: no three.js and no DOM, so tools/check.mjs can run it in Node.
//
// state.sightings.rescue = {
//   next,     how many castaways you have taken aboard: the roster's index of the next one
//   aboard,   null, or { who, port, day } while you carry somebody (who: a roster id; port: an island id)
//   saved,    how many you have carried home
// }
import { CASTAWAY } from './config.js';
import { clearHeading } from './sightings.js';
import { CASTAWAY_TEXT } from './castaway-text.js';

// Who is on the sandbar, in this order. `home` is a port's name; `gift` a piece
// for the wardrobe; `goat` and `two` change who stands on the sand and on deck;
// `letter` stays put and gives you a letter to carry instead.
export const ROSTER = [
  { id: 'birdwatcher', home: 'Windrest', gold: 90, profile: { name: 'Birdwatcher', skin: 's3', head: 'long', eyes: { color: 'hazel', shape: 'round' }, hair: { style: 'bob', color: 'silver' }, face: { blush: true, freckles: true }, hat: { style: 'straw', color: 'sand' }, top: { style: 'vest', color: 'khaki', shirt: 'white' }, bottom: { style: 'cargo', color: 'moss' }, boots: { style: 'tall', color: 'leather' }, neck: { style: 'none', color: 'cream' }, extra: { style: 'satchel', color: 'tan' } } },
  { id: 'goat', home: 'Driftwood Landing', gold: 80, goat: true },
  { id: 'newlyweds', home: 'Lanternfall', gold: 150, two: true,
    profile: { name: 'Newlywed', skin: 's6', head: 'heart', eyes: { color: 'brown', shape: 'round' }, hair: { style: 'buns', color: 'black' }, face: { blush: true, freckles: false }, hat: { style: 'none', color: 'cream' }, top: { style: 'sailor', color: 'white', shirt: 'cream' }, bottom: { style: 'skirt', color: 'white' }, boots: { style: 'sandals', color: 'tan' }, neck: { style: 'shells', color: 'cream' }, extra: { style: 'none', color: 'tan' } },
    partner: { name: 'Newlywed', skin: 's2', head: 'square', eyes: { color: 'blue', shape: 'sleepy' }, hair: { style: 'curly', color: 'ginger' }, face: { blush: true, freckles: true }, hat: { style: 'none', color: 'cream' }, top: { style: 'coat', color: 'navy', shirt: 'white' }, bottom: { style: 'trousers', color: 'navy' }, boots: { style: 'chunky', color: 'leather' }, neck: { style: 'neckerchief', color: 'coral' }, extra: { style: 'none', color: 'tan' } } },
  { id: 'mapmaker', home: 'Northwatch', gold: 110, profile: { name: 'Mapmaker', skin: 's5', head: 'oval', eyes: { color: 'grey', shape: 'sharp' }, hair: { style: 'buzz', color: 'darkBrown' }, face: { blush: false, freckles: false }, hat: { style: 'tricorn', color: 'charcoal' }, top: { style: 'coat', color: 'mustard', shirt: 'cream' }, bottom: { style: 'trousers', color: 'charcoal' }, boots: { style: 'tall', color: 'leather' }, neck: { style: 'scarf', color: 'navy' }, extra: { style: 'backpack', color: 'tan' } } },
  { id: 'fisherman', home: 'Brightwater', gold: 100, gift: 'hat:fisher', profile: { name: 'Fisherman', skin: 's4', head: 'square', eyes: { color: 'brown', shape: 'sleepy' }, hair: { style: 'buzz', color: 'silver' }, face: { blush: true, freckles: false }, hat: { style: 'fisher', color: 'navy' }, top: { style: 'jumper', color: 'navy', shirt: 'cream' }, bottom: { style: 'trousers', color: 'khaki' }, boots: { style: 'tall', color: 'charcoal' }, neck: { style: 'none', color: 'cream' }, extra: { style: 'none', color: 'tan' } } },
  { id: 'hermit', home: 'Coralgate', gold: 120, letter: true, profile: { name: 'Hermit', skin: 's7', head: 'long', eyes: { color: 'amber', shape: 'sleepy' }, hair: { style: 'curly', color: 'platinum' }, face: { blush: false, freckles: false }, hat: { style: 'none', color: 'cream' }, top: { style: 'poncho', color: 'sand', shirt: 'khaki' }, bottom: { style: 'shorts', color: 'khaki' }, boots: { style: 'sandals', color: 'tan' }, neck: { style: 'none', color: 'cream' }, extra: { style: 'satchel', color: 'leather' } } },
];
// …and after them, round again: a plain fisherman who needs a lift, home to each of these in turn
export const FISHER_HOMES = ['Brightwater', 'Northwatch', 'Lanternfall', 'Windrest', 'Driftwood Landing', 'Coralgate', 'Frostharbor'];
const FISHER = { id: 'fisher', profile: { name: 'Fisherman', skin: 's5', head: 'round', eyes: { color: 'hazel', shape: 'round' }, hair: { style: 'spiky', color: 'auburn' }, face: { blush: true, freckles: true }, hat: { style: 'bandana', color: 'crimson' }, top: { style: 'sailor', color: 'sky', shirt: 'white' }, bottom: { style: 'shorts', color: 'navy' }, boots: { style: 'sandals', color: 'tan' }, neck: { style: 'none', color: 'cream' }, extra: { style: 'none', color: 'tan' } } };

/** Who the castaway is, by how many you have taken aboard: the roster in order, then a fisherman. */
export function whoAt(next = 0) {
  if (next < ROSTER.length) return ROSTER[next];
  const k = next - ROSTER.length;
  // 80-150 gold, by turn (nothing random: the same save always pays the same)
  const [lo, hi] = CASTAWAY.gold, steps = (hi - lo) / 10;
  return { ...FISHER, home: FISHER_HOMES[k % FISHER_HOMES.length], gold: lo + ((k * 3) % (steps + 1)) * 10 };
}

/** A roster entry (or the plain fisherman) by id. */
export function whoById(id) {
  return ROSTER.find((R) => R.id === id) || (id === FISHER.id ? { ...FISHER, gold: CASTAWAY.gold[0] } : null);
}

// ------------------------------------------------------------------ the save
export const blankRescue = () => ({ next: 0, aboard: null, saved: 0 });

/** The save's record, from a save of any age. */
export function normalizeRescue(r) {
  const out = blankRescue();
  if (!r || typeof r !== 'object') return out;
  const n = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  out.next = n(r.next); out.saved = n(r.saved);
  const A = r.aboard;
  if (A && typeof A === 'object' && whoById(A.who) && Number.isInteger(A.port)) out.aboard = { who: A.who, port: A.port, day: n(A.day) || 1 };
  return out;
}

/** Earned with the fifth rescue: the cork lifebuoy for the paint yard (paints.js). */
export const buoyEarned = (state) => (state?.sightings?.rescue?.saved || 0) >= CASTAWAY.buoy;

// ------------------------------------------------------------------ the event
const SAND = 2.7; // the radius of each of the three lumps of sand the boat bumps into

/**
 * The sandbar and whoever is on it, as an actor for the event director:
 * start(), update(dt, ctx), leave(), stop(), pos, size, done.
 *   phase   'wave'    waiting and waving (and jumping) on the sand
 *           'wade'    taken aboard: wading out and climbing up (`wadeK` 0-1)
 *           'letter'  the hermit, who stays put and hands you a letter
 *           'fisher'  a fishing boat coming in for them (`fisher`: { x, z, heading, step })
 *           'clear'   nobody on it: it waits for you to sail off
 *           'sink'    the tide covering it (`down` metres)
 *   taken   you took them aboard (or the hermit's letter)
 *   picked  the fishing boat took them
 * stop() at any moment leaves `picked` true for anyone still on the sand, and
 * `unsaid` until the game has said so (rescue.js ended()).
 * ctx: { boat: { x, z, heading, speed }, sea?, bump(x, z, r, kind, soft), say(text) }
 */
export class CastawayEvent {
  constructor(whoNext = () => whoAt(0)) {
    this.whoNext = whoNext;
    this.pos = { x: 0, z: 0 };
    this.size = 10;
    this.done = true;
    this.phase = 'gone';
  }

  /** Somebody is still on the sand (nobody has come for them yet; the hermit stays even after he gives you his letter). */
  get waiting() { return !this.done && !this.picked && (!this.taken || !!this.who?.letter); }

  start({ at, rng, boat }) {
    this.pos.x = at.x; this.pos.z = at.z;
    this.who = this.whoNext();
    this.len = 10 + rng() * 4;
    this.angle = rng() * Math.PI;        // which way the spit runs
    this.age = rng() * 5;
    this.life = CASTAWAY.life;
    this.came = false;                    // you came within CASTAWAY.near
    this.taken = false; this.picked = false; this.unsaid = false;
    this.wadeK = 0; this.letterT = 0; this.sentOn = false; this.down = 0; this.clearT = 0; this.saidAground = false;
    this.fisher = null;
    this.from = boat ? { x: boat.x, z: boat.z } : { x: at.x, z: at.z - 200 };
    this.close = Math.hypot(this.from.x - at.x, this.from.z - at.z) < CASTAWAY.near;
    this.phase = 'wave';
    this.done = false;
  }

  /**
   * Sail on, or the director wants the sea clear: the fishing boat comes for
   * anyone still there. (Not while you are on your way to them: within
   * CASTAWAY.near it waits until you sail off, so Sable never snatches them away.)
   */
  leave() {
    if (this.done) return;
    if (this.phase === 'wave' && this.close) this.sentOn = true;
    else if (this.phase === 'wave') this.sendFisher();
    // (the hermit, with his letter: the fishing boat comes for him when he's done talking)
    else if (this.phase === 'clear') this.phase = 'sink';
  }

  stop() {
    if (this.waiting) { this.picked = true; this.unsaid = true; }
    this.done = true;
    this.phase = 'gone';
  }

  /** "Take them aboard": they wade out (or, the hermit, hand over a letter). */
  takeAboard() {
    if (this.phase !== 'wave') return false;
    this.taken = true;
    this.phase = this.who.letter ? 'letter' : 'wade';
    return true;
  }

  /** The three lumps of sand along the spit, in world space: [x, z]. */
  lumps() {
    const s = Math.sin(this.angle), c = Math.cos(this.angle), off = this.len / 2 - SAND;
    return [-off, 0, off].map((t) => [this.pos.x + s * t, this.pos.z + c * t]);
  }

  /** A fishing boat comes from the far side of the sandbar, through open water. */
  sendFisher() {
    const F = CASTAWAY.fisher, away = Math.atan2(this.pos.x - this.from.x, this.pos.z - this.from.z);
    const h = (this.sea && clearHeading(this.sea, this.pos, F.from, away, 20)) ?? away;
    const stand = SAND + 6;
    this.fisher = { x: this.pos.x + Math.sin(h) * F.from, z: this.pos.z + Math.cos(h) * F.from, heading: h + Math.PI, step: 'in', t: 0, stand };
    this.phase = 'fisher';
  }

  update(dt, ctx) {
    if (this.done) return;
    this.sea = ctx.sea;
    this.age += dt;
    const b = ctx.boat, d = Math.hypot(b.x - this.pos.x, b.z - this.pos.z);
    // the sand is solid: a soft stop, the boat runs aground with no harm done
    if (this.phase !== 'sink' || this.down < 0.6) {
      for (const [x, z] of this.lumps()) {
        if (ctx.bump?.(x, z, SAND, 'sand', 0) === 'aground' && !this.saidAground) { this.saidAground = true; ctx.say?.(CASTAWAY_TEXT.aground); }
      }
    }
    if (d < CASTAWAY.near) this.came = true;
    this.close = d < CASTAWAY.near;
    this.from = { x: b.x, z: b.z };
    switch (this.phase) {
      case 'wave': {
        // they wait while you are right there; otherwise not for ever
        if (d > CASTAWAY.reach * 2) this.life -= dt;
        if (this.life <= 0 || (this.came && d > CASTAWAY.sailOn) || (this.sentOn && !this.close)) this.sendFisher();
        break;
      }
      case 'wade':
        this.wadeK = Math.min(1, this.wadeK + dt / CASTAWAY.wade);
        if (this.wadeK >= 1) this.phase = 'clear';
        break;
      case 'letter':
        // he waves you off, and a fishing boat comes for him anyway
        this.letterT += dt;
        if (this.letterT > 6) this.sendFisher();
        break;
      case 'fisher': this.runFisher(dt, ctx); break;
      case 'clear':
        this.clearT += dt;
        if (d > 140 || this.clearT > 40) this.phase = 'sink';
        break;
      case 'sink':
        this.down += dt * 0.5;
        if (this.down > 2.5 && (!this.fisher || this.fisher.step === 'off')) { this.done = true; this.phase = 'gone'; }
        break;
    }
    if (this.phase === 'sink' && this.fisher?.step === 'out') this.runFisher(dt, ctx);
  }

  /** The fishing boat: in to the sandbar, a moment alongside while they climb in, and away. */
  runFisher(dt, ctx) {
    const F = this.fisher, C = CASTAWAY.fisher;
    F.t += dt;
    if (F.step === 'in') {
      const dx = this.pos.x - F.x, dz = this.pos.z - F.z, d = Math.hypot(dx, dz);
      F.heading = Math.atan2(dx, dz);
      const v = Math.min(C.speed, Math.max(1.5, (d - F.stand) * 0.8));
      if (d <= F.stand + 0.3) { F.step = 'wait'; F.t = 0; F.speed = 0; }
      else { F.x += (dx / d) * v * dt; F.z += (dz / d) * v * dt; F.speed = v; }
    } else if (F.step === 'wait') {
      if (F.t > C.wait * 0.5 && this.waiting) { this.picked = true; ctx.say?.(this.taken ? CASTAWAY_TEXT.hermitPicked : CASTAWAY_TEXT.picked); }
      if (F.t > C.wait) { F.step = 'out'; F.t = 0; this.phase = 'sink'; }
    } else if (F.step === 'out') {
      // turn round and sail off the way it came
      const want = Math.atan2(F.x - this.pos.x, F.z - this.pos.z);
      F.heading += Math.atan2(Math.sin(want - F.heading), Math.cos(want - F.heading)) * Math.min(1, dt * 0.8);
      F.speed = Math.min(C.speed, (F.speed || 0) + dt * 2);
      F.x += Math.sin(F.heading) * F.speed * dt; F.z += Math.cos(F.heading) * F.speed * dt;
      if (F.t > 25) F.step = 'off';
    }
  }
}
