// The stalls' three games on paper (Phase 28.4a, docs/feature-plan.md, "The stalls"): the rules of each, run a frame at a time, and a test
// player for each. Pure: no three.js, no DOM, no dice of its own. Nothing in the game reads it yet: the stalls, the look, the fees and
// the prizes are 28.4b's. What a go costs and wins is GAMES in festival-rules.js, the numbers FESTIVAL in config.js.
//
// Every game is made when it is paid for and then given each frame: `const cues = G.update(dt, input)`.
//   input      toss, cups: { press, stick }: `press` true on the one frame the button goes down, `stick` across (-1 to 1);
//              dash: where you are, { x, y, z } (the controller goes on carrying you; while `state` is 'ready' it should be held)
//   cues       the sounds to play now, each { sound, … } as audio.play(cue.sound, cue) takes them (audio/festival.js); mostly none
//   G.over     null while it goes on, then { won, n, time }: n rings on, rounds right or lanterns touched, and how long it took (s).
//              To walk away from a game, let go of it: it keeps nothing
// A press counts for the picture it was made on: it is taken before the clock moves. What moves goes by the clock and not by the
// frame, so a game is the same at any frame rate. What the look draws it from is said over each.
import { FESTIVAL } from './config.js';
import { LAY } from './festival-lay.js';

const NONE = [], TAU = Math.PI * 2;
const ease = (k) => k * k * (3 - 2 * k), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ------------------------------------------------------------------ ring toss
/** Where the aim is `t` seconds into a game of ring toss: from -1 over to 1 and back, slowest at the ends. */
export const aimAt = (t, Q = FESTIVAL.toss) => -Math.cos((t / Q.swing) * TAU);

/**
 * Ring toss. For the look:
 *   aim     where a ring let go of now would come down, -1 to 1 along the board; `posts` is where they stand, on the same line
 *   state   'aim' (a ring in your hand: `ready` once a press would throw it) | 'air' | 'over'
 *   rings   those thrown, in order: { u, post, k }: where it comes down, which post it is on (-1: none), and how far through the air (1: landed)
 *   left    how many are still to throw, the one in your hand among them; `on`, how many are on a post
 * A post takes as many rings as you can put on it.
 */
export class RingToss {
  constructor(Q = FESTIVAL.toss) {
    this.Q = Q; this.posts = Q.posts;
    this.t = 0; this.state = 'aim'; this.rings = []; this.on = 0; this.over = null;
    this.since = FESTIVAL.ready;     // (from when the stall waits for this ring)
  }

  get aim() { return aimAt(this.t, this.Q); }
  get left() { return this.Q.rings - this.rings.length; }
  get ready() { return this.state === 'aim' && this.t >= this.since; }

  update(dt, input = {}) {
    if (this.over) return NONE;
    const Q = this.Q, cues = [];
    if (input.press && this.ready) {
      const u = this.aim;
      this.rings.push({ u, post: Q.posts.findIndex((p) => Math.abs(p - u) <= Q.on), k: 0, at: this.t });
      this.state = 'air';
      cues.push({ sound: 'ring-throw' });
    }
    this.t += dt;
    if (this.state === 'air') {
      const R = this.rings[this.rings.length - 1];
      R.k = clamp((this.t - R.at) / Q.fly, 0, 1);
      if (R.k < 1) return cues;
      this.state = 'aim'; this.since = R.at + Q.fly;
      if (R.post >= 0) cues.push({ sound: 'ring-on', n: ++this.on }); else cues.push({ sound: 'ring-miss' });
      if (this.on >= Q.need) { cues.push({ sound: 'fest-win', delay: 0.5 }); this.end(true); } else if (!this.left) this.end(false);
    } else if (this.t - this.since >= Q.patience) this.end(false);
    return cues;
  }

  end(won) { this.state = 'over'; this.over = { won, n: this.on, time: this.t }; }
}

// ------------------------------------------------------------------ three cups
/** The pairs of places that can change over. The last two go round the one in the middle. */
export const PAIRS = [[0, 1], [1, 2], [0, 2]];

/** A shuffle: `n` changes, each another pair than the one before (which would only put them back). `rand()`: 0 up to 1, the caller's. */
export function shuffle(n, rand) {
  const out = [];
  for (let i = 0, last = -1; i < n; i++) { last = last < 0 ? Math.floor(rand() * 3) : (last + 1 + Math.floor(rand() * 2)) % 3; out.push(PAIRS[last]); }
  return out;
}

/**
 * Three cups. All its dice are thrown as it is made. For the look:
 *   cups    three: { x, z, up }: along the board in places (-1, 0, 1), out of the row towards you (+) or away as two go round each other, and
 *           how far it is lifted (0 to 1). They are the same three cups all along, so whatever is drawn of one stays on it
 *   shell   which cup it is under; only to be drawn while that cup is `up`
 *   state   'show' (the shell shown) | 'shuffle' | 'point' | 'lift' (the one pointed at held up; when it is wrong, the shell's after it) | 'over'
 *   at      the place pointed at (0, 1, 2), while it is 'point'. A push of the stick moves it one along
 *   round   which of the three it is (0, 1, 2); `swap`, which change of it
 */
export class ThreeCups {
  constructor(rand, Q = FESTIVAL.cups) {
    this.Q = Q;
    this.t = 0; this.state = 'show'; this.k = 0; this.over = null;
    this.round = 0; this.swap = 0; this.at = 1; this.pushed = false;
    this.shell = Math.floor(rand() * 3);
    this.shuffles = Q.rounds.map((R) => shuffle(R.swaps, rand));
    this.order = [0, 1, 2];        // (which cup stands in each place)
    this.cups = this.order.map((_, i) => ({ x: i - 1, z: 0, up: 0 }));
    this.begun = 0;                // (when this state, or this change, began)
  }

  /** Which place the shell is in. */
  get where() { return this.order.indexOf(this.shell); }

  update(dt, input = {}) {
    if (this.over) return NONE;
    const cues = [];
    if (this.state === 'point') this.point(input, cues);
    this.t += dt;
    while (!this.over && this.t - this.begun >= this.lasts() - 1e-9) this.next(cues);
    this.place();
    return cues;
  }

  /** How long what is going on goes on (s). */
  lasts() {
    const Q = this.Q;
    return { show: Q.show, shuffle: Q.rounds[this.round].dur + Q.gap, point: Q.patience, lift: Q.lift }[this.state];
  }

  point(input, cues) {
    const s = input.stick || 0;
    if (Math.abs(s) < 0.3) this.pushed = false;
    else if (Math.abs(s) > 0.5 && !this.pushed) { this.pushed = true; this.at = clamp(this.at + Math.sign(s), 0, 2); }
    if (!input.press) return;
    this.state = 'lift'; this.begun = this.t;
    cues.push({ sound: this.at === this.where ? 'cups-right' : 'cups-wrong' });
    if (this.at === this.where && this.round === this.Q.rounds.length - 1) cues.push({ sound: 'fest-win', delay: 0.5 });
  }

  next(cues) {
    const was = this.begun;
    this.begun += this.lasts();
    if (this.state === 'show') this.change(0, cues);
    else if (this.state === 'shuffle') {
      const [a, b] = this.shuffles[this.round][this.swap], O = this.order;
      [O[a], O[b]] = [O[b], O[a]];
      if (this.swap + 1 < this.shuffles[this.round].length) this.change(this.swap + 1, cues);
      else { this.state = 'point'; this.at = 1; this.pushed = true; }   // (a stick held since before is not a push)
    } else if (this.state === 'point') this.end(false, this.round);
    else if (this.at !== this.where) this.end(false, this.round, was);
    else if (this.round === this.Q.rounds.length - 1) this.end(true, this.round + 1, was);
    else { this.round++; this.change(0, cues); }
  }

  change(i, cues) { this.state = 'shuffle'; this.swap = i; cues.push({ sound: 'cups-slide', dur: this.Q.rounds[this.round].dur }); }

  end(won, n, time = this.begun) { this.state = 'over'; this.over = { won, n, time }; }

  /** Where the cups are now. */
  place() {
    const Q = this.Q, t = this.t - this.begun, C = this.cups;
    this.order.forEach((c, i) => { C[c].x = i - 1; C[c].z = 0; C[c].up = 0; });
    const held = (from, to) => clamp(Math.min((t - from) / 0.2, (to - t) / 0.2), 0, 1);
    if (this.state === 'show') C[this.shell].up = held(0, Q.show);
    else if (this.state === 'shuffle') {
      const k = clamp(t / Q.rounds[this.round].dur, 0, 1), [a, b] = this.shuffles[this.round][this.swap], A = C[this.order[a]], B = C[this.order[b]];
      // (the one going right passes nearer you, the other behind; round a cup between them they go wider)
      const along = (b - a) * ease(k), out = Math.sin(k * Math.PI) * Q.pass * (b - a);
      A.x += along; B.x -= along; A.z = out; B.z = -out;
    } else if (this.state === 'lift') {
      const right = this.at === this.where;
      C[this.order[this.at]].up = held(0, right && this.round < Q.rounds.length - 1 ? Q.lift : Infinity);
      if (!right) C[this.shell].up = held(Q.lift / 2, Infinity);
    } else if (this.over) { C[this.shell].up = 1; if (this.over.n > this.round || this.at !== this.where) C[this.order[this.at]].up = 1; }
  }
}

// ------------------------------------------------------------------ the lantern dash
/** How long the candle burns in `port` (s); New Saltmarsh's goes by its look (`stage`, 0 to 3). */
export function candleIn(port, stage = 0) { const c = FESTIVAL.dash.candle[port]; return Array.isArray(c) ? c[stage] : c; }

/**
 * The lantern dash, for `dash` (layFestival's: { from, lanterns }) and the town's candle (candleIn). For the look:
 *   state   'ready' (`t` counts up to 0) | 'run' | 'over'
 *   burn    how much of the candle is left, 1 to 0; `left`, the same in seconds
 *   lit     a flag a lantern: touched or not; `n`, how many are
 *   next    which to run for: the first not touched in the order they are laid in (they count in any order), -1 when there is none
 */
export class LanternDash {
  constructor(dash, candle, Q = FESTIVAL.dash) {
    this.Q = Q; this.lanterns = dash.lanterns; this.candle = candle;
    this.t = -FESTIVAL.ready; this.lit = dash.lanterns.map(() => false); this.n = 0; this.over = null;
  }

  get state() { return this.over ? 'over' : this.t < 0 ? 'ready' : 'run'; }
  get left() { return clamp(this.candle - this.t, 0, this.candle); }
  get burn() { return this.left / this.candle; }
  get next() { return this.lit.indexOf(false); }

  update(dt, pos) {
    if (this.over) return NONE;
    this.t += dt;
    if (this.t < 0) return NONE;
    const cues = [];
    this.lanterns.forEach((p, i) => {
      if (this.lit[i] || Math.hypot(p.x - pos.x, p.z - pos.z) > LAY.dash.reach || Math.abs(p.y - pos.y) > this.Q.up) return;
      this.lit[i] = true;
      cues.push({ sound: 'dash-lantern', n: ++this.n });
    });
    if (this.n === this.lit.length) { cues.push({ sound: 'fest-win', delay: 0.4 }); this.over = { won: true, n: this.n, time: this.t }; }
    else if (this.t >= this.candle) this.over = { won: false, n: this.n, time: this.candle };
    return cues;
  }
}

// ------------------------------------------------------------------ the test players
// Each is made for a game and called every frame before its update, `const input = play(dt)`. They know only what a person could see, act
// on it `react` late, and their thumb comes down a little off the moment they meant (FESTIVAL.player). `rand`: the caller's dice.
const spread = (rand) => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(rand() * TAU);

/** Ring toss, played with care: it watches the swing, picks the next post the aim will come to, and lets go as it gets there. */
export function tossPlayer(G, rand, P = FESTIVAL.player) {
  const { swing, posts } = G.Q, turn = swing / TAU;
  // (when the aim is over each post: twice a swing)
  const passes = posts.flatMap((p) => [Math.acos(-p) * turn, swing - Math.acos(-p) * turn]);
  let when = null;
  return (dt) => {
    if (G.state !== 'aim') { when = null; return { press: false }; }
    if (when === null && G.ready) {
      const from = G.t + P.react + 2 * P.shake;
      when = Math.min(...passes.map((a) => a + Math.ceil((from - a) / swing) * swing)) + P.late + P.shake * spread(rand);
    }
    return { press: when !== null && when < G.t + dt };
  };
}

/** Three cups, played with care: its eye stays on one cup, looking `look` s apart and a little blurred, and takes the nearest to where that cup was going for it. Then it points. */
export function cupsPlayer(G, rand, P = FESTIVAL.player) {
  let eye = null, looked = 0, wait = 0, pushed = false;
  const see = () => G.cups.map((c) => ({ x: c.x + P.blur * spread(rand), z: c.z + P.blur * spread(rand), up: c.up }));
  return (dt) => {
    looked += dt;
    if (G.state !== 'point') { wait = P.react; pushed = false; }
    if (G.state === 'show' || (G.state === 'lift' && G.cups[G.shell].up > 0.5)) { const c = G.cups[G.shell]; eye = { x: c.x, z: c.z, vx: 0, vz: 0 }; looked = 0; } else if (G.state !== 'over' && looked >= P.look - 1e-9) {
      const X = eye.x + eye.vx * looked, Z = eye.z + eye.vz * looked, c = see().reduce((m, q) => (Math.hypot(q.x - X, q.z - Z) < Math.hypot(m.x - X, m.z - Z) ? q : m));
      eye = { x: c.x, z: c.z, vx: (c.x - eye.x) / looked, vz: (c.z - eye.z) / looked };
      looked = 0;
    }
    if (G.state !== 'point' || (wait -= dt) > 0) return { press: false, stick: 0 };
    const to = clamp(Math.round(eye.x) + 1, 0, 2);
    if (to === G.at) return { press: true, stick: 0 };
    // (a push, and back to the middle before the next)
    pushed = !pushed; wait = P.react / 3;
    return { press: false, stick: pushed ? Math.sign(to - G.at) : 0 };
  };
}

/**
 * The lantern dash: a runner for controller `ctl`, its input the controller's ({ wishX, wishZ, run }). At the start and at every lantern it stops and looks
 * about for the next (`react` and `pause`), then runs there by `way(from, to)`, the points of a walk (town-walk.js); held up, it keeps to every point of the walk for a while, then sidesteps.
 * `order`: another than the one they are laid in. `run: false`: it walks.
 */
export function dashPlayer(G, ctl, way, { order = G.lanterns.map((_, i) => i), run = true, P = FESTIVAL.player } = {}) {
  const inp = { wishX: 0, wishZ: 0, run };
  let to = -1, path = null, i = 0, best = Infinity, still = 0, careful = 0, wait = 0;
  return (dt) => {
    inp.wishX = inp.wishZ = 0;
    if (G.state !== 'run') return inp;
    const go = order.find((k) => !G.lit[k]), p = ctl.pos;
    if (go !== to) { to = go; path = null; wait = P.react + P.pause; }
    if ((wait -= dt) > 0) return inp;
    if (!path) { path = way(p, G.lanterns[to]); i = 0; best = Infinity; still = 0; careful = 0; }
    if (!path?.length) return inp;
    const off = (q) => Math.hypot(q.x - p.x, q.z - p.z);
    // (the farthest point within reach; held up, each one in turn)
    if ((careful -= dt) <= 0) while (i + 1 < path.length && off(path[i + 1]) < 0.9 && Math.abs(path[i + 1].y - p.y) < 0.6) { i++; best = Infinity; }
    while (i + 1 < path.length && off(path[i]) < 0.35) { i++; best = Infinity; }
    const B = path[i], d = off(B) || 1;
    if (d < best - 0.02) { best = d; still = 0; } else still += dt;
    if (still > 0.4 && careful <= 0) careful = 2;
    if (still > 4) { path = null; return inp; }     // (lost: it looks for the way afresh)
    let x = (B.x - p.x) / d, z = (B.z - p.z) / d;
    if (still > 1) { const side = Math.floor(still / 0.3) % 2 ? 1 : -1; [x, z] = [x * 0.5 - z * side, z * 0.5 + x * side]; }
    inp.wishX = x; inp.wishZ = z;
    return inp;
  };
}
