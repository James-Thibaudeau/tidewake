// Third-person follow camera for exploring ashore: orbits the explorer, drag
// to turn and wheel/pinch to zoom (same feel as the sailing camera), swings in
// behind the direction of travel when you haven't touched it for a moment,
// and pulls in when scenery gets between it and you.
//
// Climbing round a tree it becomes a tower camera: it looks straight in at
// the trunk and orbits with you, so left and right on the stick run round the
// tree and jumps go across the screen, where gaps are easy to judge. A drag
// there is kept as an offset from that view until you leave the tree.
//
// Along a cliff face (level.faces, e.g. Archway Isle's traverse) it hangs
// out over the water and looks straight in at the rock, the same way, so left
// and right run along the ledges.
//
// Under a bough or a ledge it ducks: it looks along more level, from below
// the thing overhead, instead of rising into it.
//
// Under water (a dive: level.ceiling) it never rises out through the sea's top.
//
// In an air bell (`pocket`, set by dive-play.js; its shell isn't drawn then) it stands nearer and lower, to
// see you with your helmet in the air. Once you stand still, if a rock or a wreck's side is close behind it,
// it comes round, or up, to the nearest view with room, so it is never pressed against the helmet.
//
// Down an ice slide (ctrl.ride, set by slide.js) it follows from behind and
// above, and where the ice is steep it swings out to one side of it. A boulder
// run's plunge (run.js) sets ctrl.ride too, and is followed the same way.
//
// On a ladder (ctrl.ladder, set by ladders.js) it comes round behind you and
// a little above, square to the wall, and stands back far enough to see the
// ladder's head. A drag is kept as an offset until you let go of the ladder.
//
// Swimming up a waterfall (ctrl.swim, set by swim.js) it does the same.
//
// Pushing a boulder (ctrl.push, set by boulders.js) it stands back a little,
// so you can see where the groove ends.
//
// On a vine (ctrl.vine, set by vines.js) it comes round side-on, square to the
// swing, on whichever side is nearer the view you had (or the side the vine
// asks for, `view`, when you come straight at it), and stands well back, so
// the swing goes across the screen and you can judge the far side. It looks at
// the middle of the swing more than at you, and stays side-on after you let
// go until you land: left and right on the stick go on meaning what they did.
// On a boulder run (ctrl.run, set by run.js) it is behind and above you,
// looking down the gully a few seconds ahead; it looks back up the gully as
// the boulder rolls out and as it jams in the gate, climbs as the boulder
// closes so the boulder is never between it and you, and shakes with it.
//
// In an arena (level.arena: the Yeti's plateau, ashore/yeti.js) it keeps you and
// him both in shot: it eases round behind you and turned towards him, so his
// wind-up is always in view, and stands further back (further still on a phone
// held upright). It comes in over a second as you step up, with no cut, and the
// stick moves you as it does everywhere: it is a second subject, not a lock-on.
// (One with a `pitch`, and a `lean` of its own, is looked down at: what is under the lip of the Deep, ashore/dive.js.)
//
// Among houses (level.streets: a town, ashore/town-level.js) a wall close behind
// you doesn't bring it in on top of you: it rises until it sees you over the
// wall, or down the front of it, and it never goes into one. Where it must stand close all the same (your back to a door)
// it steps to one side and up, and looks past your shoulder: what you came to look at is what you see, not your back.
//
// Sitting on the bench at the top of a town (sit(), called by town-bench.js) it lifts to a view given to it, and
// eases back to you as you stand. A drag there looks round a little and is kept until you do.
//
// In a jump it keeps the height of the last ground stood on, so hops read
// against a still horizon: it rises once you land somewhere higher, and
// follows you down only once you drop below it (or up, past ASHORE.feel.camHold,
// when a vent throws you).
import { raycast } from './collide.js';
import { ASHORE } from '../config.js';

const damp = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const smooth = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };
const HAND_OVER = 1.4; // seconds the view takes to come round behind you after a run's plunge (camera, run)
// Among houses: how far back it wants to stand (`room`, m) and how far makes it worth rising for (`worth`: less, and all
// you'd see is the top of your hat); how it looks for a way up to that (rad: by `step`, to `top` where it can step at least
// `beside` aside to look past your shoulder, else to `over`), how fast it rises and
// comes down (1/s); the least it stands off, and how near is so near that it rises whatever it gains (`pinned`, m). What it
// keeps clear is the near edge of the picture, `near` in front of it and `wide` to each side: nothing nearer is drawn, so
// with a wall square behind you it may stand back into it.
const STREET = { room: 4.2, worth: 2.8, step: 0.14, top: 0.8, over: 1.25, beside: 0.3, up: 5, down: 1.6, least: 0.9, pinned: 1.2, near: 0.2, wide: 0.5 };
// Past your shoulder: it begins to step aside with less than `from` metres behind you and is all the way with `all`; how far to
// the side (m, and never more than `across` of the way to the picture's edge) and up (more on a phone held upright, whose
// picture has no room at the side), how much it keeps from what stands beside you (m) and how fast it goes (1/s)
const SHOULDER = { from: 3.1, all: 1.9, side: 0.8, across: 0.58, up: 0.2, tall: 0.5, keep: 0.6, rate: 4 };
// Sitting: how long the view takes to lift to the bench's and to come back (s), how far a drag may turn and tip it (rad), and
// how far out over the drop it swings (m) when a wall stands straight between the two (a tower's shaft)
const SIT = { lift: 1.6, back: 0.9, turn: 0.75, tip: 0.2, swing: 3.5 };
// In an air bell: how far back it stands (m; more on a phone held upright, whose picture is narrow) at the usual zoom, how high
// it looks from (rad), how much higher it looks at and how much either side it keeps clear (m), how fast it settles (1/s), and the views it tries (turns either way, and heights: rad)
const BELL = { room: 4.4, tall: 6, pitch: 0.14, up: 0.2, wide: 1.2, rate: 4, turns: [0, 0.4, 0.8, 1.2, 1.6, 2, 2.4, 2.8, Math.PI], pitches: [0.14, 0.4, 0.7, 1] };
const LEAD = -0.075; // seconds of the player's turning the tower view leads by (tuned: holding left hugs the trunk very slightly)

export class FollowCamera {
  /**
   * @param camera  a THREE.PerspectiveCamera (only position/lookAt are used)
   * @param level   the level (raycast + groundAt + waterY)
   */
  constructor(camera, level) {
    this.camera = camera;
    this.level = level;
    this.yaw = 0;          // heading the camera looks along (forward = (sin yaw, cos yaw))
    this.pitch = 0.32;     // radians above horizontal
    this.dist = 7.5;       // wanted distance
    this.cur = 7.5;        // actual distance after pull-in
    this.lastLook = -Infinity;
    this.time = 0;
    this.target = { x: 0, y: 0, z: 0 };
    this.ahead = { x: 0, z: 0 };
    this.headHeight = 1.35;
    this.extra = 0;        // context pull-back (high up, around trees), smoothed
    this.hub = null;       // the tree we're climbing round, if any
    this.hubOff = 0;       // the view's turn away from "straight at the trunk"
    this.hubManual = false; // the player set that turn by dragging
    this.lead = 0;
    this.faceIn = 0;       // on a cliff face: the eased way in at the rock
    this.duck = 0;         // 0..1: how far the view has dropped to get under something overhead
    this.lift = 0;         // among houses: how much higher the view looks from, to clear a wall behind you (rad, eased)
    this.past = { x: 0, y: 0, z: 0, s: 0, side: 1, want: 1, rise: false }; // …and close to a wall, how far it has stepped aside, to look past your shoulder (`s`: across the picture, m, eased)
    this.solid = null;     // the level minus thin things, for pull-in checks
    this.rideSide = 0;     // down an ice slide: 0..1, how far the view has swung out to the side of it
    this.rideHead = null;  // …and the way the slide runs, smoothed
    this.floorY = 0;       // feet height of the last ground stood on (held through a jump)
    this.swing = null;     // the vine you are on, or last let go of and haven't landed from
    this.vineYaw = 0;      // …and the side-on view of it
    this.shake = 0;        // on a boulder run: how hard the boulder shakes the view (m)
    this.runIn = Infinity; // on a run: seconds since its plunge handed over (the view comes round behind gently)
    this.arenaK = 0;       // in an arena: 0..1, how far the view has come round to take in its second subject (eased)
    this.focus = null;     // …and that subject: { x, y, z, tall }
    this.pocket = null;    // the air bell you are in (a dive's), or null
    this.pocketK = 0;      // …0..1: how far the view has settled into it (eased)
    this.pocketView = null; // …and the view it is coming round to: { yaw, pitch }, chosen as you stand still
    this.pushing = false;  // …whether you are steering (it keeps still then)
    this.pocketFor = 0;    // …and for how long (s)
    this.seat = null;      // sitting: the view asked for ({ x, y, z, yaw, pitch }: town-tops.js viewOf), or null
    this.seen = null;      // …the one it is in, or on its way out of, how it was turned by a drag, and round what it goes
    this.seenK = 0;        // …and how far into it: 0..1
  }

  /**
   * The level as the camera sees it for pull-in: thin trunks, posts and leaf
   * discs are left out, so walking round a tree doesn't make the view pop in
   * and out, and so are a town's rails and the air kept over its roofs.
   * Rebuilt if the level's colliders change.
   */
  solidView() {
    // (inside the pagoda its walls are cut away: town-inside.js)
    const L = this.level, t = this.target, open = !!L.inside && L.inside.at(t.x, t.y - this.headHeight, t.z) >= 0;
    if (this.solid && this.solid.n === L.colliders.length && this.solid.open === open) return this.solid;
    const thin = (c) => {
      if (open && (c.tag === 'shell' || c.tag === 'inside')) return true;
      // (a town's rails are drawn waist high under tall colliders, and the air over a roof is only kept: town-level.js)
      if (c.tag === 'rail' || c.tag === 'air') return true;
      if (c.type === 'cyl') return c.r < 1.2 || c.y1 - c.y0 < 0.6;
      // posts are thin both ways; a wall that's thin one way still blocks the view
      if (c.type === 'box') return Math.max(c.max[0] - c.min[0], c.max[2] - c.min[2]) < 0.9 || c.max[1] - c.min[1] < 0.35;
      // (a town's cornice is thin, and as wide as its tower: you would look down from inside it)
      if (c.cave) return false; // (a cave's roof, however little rock there is over it)
      return Math.max(c.h[0], c.h[2]) < 0.45 || (c.h[1] < 0.18 && !(L.streets && Math.min(c.h[0], c.h[2]) > 2));
    };
    this.solid = { n: L.colliders.length, open, colliders: [...L.colliders.filter((c) => !thin(c)), ...(L.screens || []).filter((c) => !(open && c.tag === 'shell'))], groundAt: (x, z, y) => L.groundAt(x, z, y), waterY: L.waterY };
    return this.solid;
  }

  /** Trees with platforms spiralling round them (from the level's layout, or listed by a hand-built level). */
  hubs() {
    if (this.level.hubs) return this.level.hubs;
    const b = this.level.layout?.branches;
    return Array.isArray(b) ? b.map((x) => x.tree).filter(Boolean) : [];
  }

  /**
   * The cliff face you're on, if any (level.faces: { path: [[x, z]…] along the
   * rock, the water on its left; base, top; reach; and its own `pitch` and `extra` }), and the way in at it:
   * { face, inward } or null. The way in is a blend of every stretch of the
   * path near you, the nearer the more, so it turns smoothly round corners.
   */
  faceAt(p) {
    let best = null;
    for (const f of this.level.faces || []) {
      if (p.y < f.base || p.y > f.top) continue;
      let sx = 0, sz = 0, dmin = Infinity;
      for (let i = 1; i < f.path.length; i++) {
        const [ax, az] = f.path[i - 1], [bx, bz] = f.path[i];
        const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz);
        const t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (l * l)));
        const d = Math.hypot(p.x - (ax + dx * t), p.z - (az + dz * t));
        if (d > f.reach + 3) continue;
        // the water is on the path's left: inward is to its right, (dz, -dx)
        const w = 1 / (d + 0.6) ** 3;
        sx += (dz / l) * w; sz += (-dx / l) * w;
        dmin = Math.min(dmin, d);
      }
      if (dmin <= f.reach && (!best || dmin < best.d)) best = { face: f, d: dmin, inward: Math.atan2(sx, sz) };
    }
    return best;
  }

  /** Jump straight to a framing behind the character (on arrival, after a respawn). */
  snap(ctrl, yaw = ctrl.yaw) {
    this.yaw = yaw;
    this.cur = this.dist;
    this.extra = 0;
    this.ahead.x = this.ahead.z = 0;
    this.target.x = ctrl.pos.x; this.target.y = ctrl.pos.y + this.headHeight; this.target.z = ctrl.pos.z;
    this.floorY = ctrl.pos.y;
    this.lastLook = -Infinity;
    this.pocketView = null; this.pocketK = 0;
    this.hub = null;
    this.swing = null;
    this.seat = this.seen = null; this.seenK = 0;
    this.duck = 0;
    this.lift = this.level.streets ? this.wantLift(this.dist) : 0;
    this.past.s = this.past.x = this.past.y = this.past.z = 0;
    // start already pulled in if something solid is in the way (no pop after a teleport)
    const hit = this.level.streets ? this.pastShoulder(this.offsetDir(), this.dist + 0.3, Infinity) : this.clear(this.offsetDir(), this.dist + 0.3);
    if (hit.hit) this.cur = Math.max(this.level.streets || hit.lining ? STREET.least : 1.4, hit.dist - (this.level.streets ? 0 : 0.4));
    this.place();
  }

  /** In an air bell, feet at `p`: the view nearest the one we have with room to stand `full` metres back: { yaw, pitch }. */
  bellView(full, p) {
    // (every rock counts here, the slim ones pull-in lets by too: one of those between hides the bell)
    const view = this.level, t = { x: p.x, y: p.y + this.headHeight + BELL.up, z: p.z }, top = this.level.ceiling ?? Infinity;
    let best = null, least = Infinity;
    for (const turn of BELL.turns) for (const s of turn ? [1, -1] : [1]) for (const pitch of BELL.pitches) {
      const yaw = this.yaw + turn * s, cp = Math.cos(pitch), d = { x: -Math.sin(yaw) * cp, y: Math.sin(pitch), z: -Math.cos(yaw) * cp };
      let room = Math.min(raycast(view, t, d, full + 0.4).dist - 0.4, (top - t.y) / Math.max(0.01, d.y));
      // (and nothing across either side of the bell, or your chest: looked for from each of them to the eye's place)
      for (const [e, down] of [[-BELL.wide, 0], [BELL.wide, 0], [0, 0.6]]) {
        const a = { x: t.x - Math.cos(yaw) * e, y: t.y - down, z: t.z + Math.sin(yaw) * e }, b = { x: t.x + d.x * full - a.x, y: d.y * full + down, z: t.z + d.z * full - a.z }, l = Math.hypot(b.x, b.y, b.z);
        room = Math.min(room, (raycast(view, a, { x: b.x / l, y: b.y / l, z: b.z / l }, l).dist / l) * full);
      }
      const cost = turn + (pitch - BELL.pitch) * 1.3 + Math.max(0, full - room) * 2;
      if (cost < least - 1e-6) { least = cost; best = { yaw: wrap(yaw), pitch }; }
    }
    return best;
  }

  /** Lift to view V ({ x, y, z, yaw, pitch }) and stay there, or (null) come back to the explorer. `out`: { x, z }, the way out over the drop. */
  sit(V, out = null) {
    this.seat = V;
    if (!V) { if (this.seen) this.seen.back = true; return; }
    this.seen = { V, turn: 0, tip: 0, out, round: this.roundFrom(V, out) };
  }

  /** Which way to swing between the camera and view V: null for straight there, else out over the drop (`out`), or that and to one side: the first with nothing in its way. */
  roundFrom(V, out) {
    if (!out) return null;
    const p = this.camera.position, view = this.solidView(), side = (e) => ({ x: (out.x - out.z * e) * 0.71, z: (out.z + out.x * e) * 0.71 });
    const at = (R, k) => { const b = R ? Math.sin(Math.PI * k) * SIT.swing : 0; return { x: p.x + (V.x - p.x) * k + (R ? R.x * b : 0), y: p.y + (V.y - p.y) * k + b * 0.3, z: p.z + (V.z - p.z) * k + (R ? R.z * b : 0) }; };
    const clear = (R) => {
      let a = at(R, 0);
      for (let i = 1; i <= 10; i++) { const b = at(R, i / 10), d = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }, l = Math.hypot(d.x, d.y, d.z); if (l > 0.01 && raycast(view, a, d, l).hit) return false; a = b; }
      return true;
    };
    const ways = [null, out, side(1), side(-1)];
    return ways.find(clear) ?? (clear(null) ? null : out);
  }

  /** The bench's view, mixed over the one the follow camera has just set. */
  seeSeat(dt) {
    this.seenK = Math.max(0, Math.min(1, this.seenK + (this.seat ? dt / SIT.lift : -dt / SIT.back)));
    if (!this.seat && this.seenK === 0) { this.seen = null; return; }
    const S = this.seen, V = this.seat || S.V;
    // (getting up: the follow camera has waited behind the view, so the way back is another than the way there)
    if (S.back) { S.round = this.roundFrom(V, S.out); S.back = false; }
    const k = smooth(this.seenK), cam = this.camera, p = cam.position, P = this.past, T = this.target, t = { x: T.x + P.x, y: T.y + P.y, z: T.z + P.z }, far = 14;
    // (once there, the follow camera waits behind the view, so getting up is looking the same way)
    if (this.seat && this.seenK === 1) { this.yaw = V.yaw + S.turn; this.lastLook = this.time; }
    const yaw = V.yaw + S.turn, pitch = V.pitch + S.tip, cp = Math.cos(pitch), bow = S.round ? Math.sin(Math.PI * k) * SIT.swing : 0;
    const mix = (a, b) => a + (b - a) * k;
    p.set(mix(p.x, V.x) + (bow ? S.round.x * bow : 0), mix(p.y, V.y) + bow * 0.3, mix(p.z, V.z) + (bow ? S.round.z * bow : 0));
    cam.lookAt(mix(t.x, V.x + Math.sin(yaw) * cp * far), mix(t.y, V.y - Math.sin(pitch) * far), mix(t.z, V.z + Math.cos(yaw) * cp * far));
  }

  /**
   * Turn stick/keys input (x = right, y = forward, -1..1) into a world-space
   * direction: forward is away from the camera.
   */
  toWorld(mx, my, out = { x: 0, z: 0 }) {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    // forward = (sin, cos), right = (-cos, sin)  (screen right when looking along forward)
    out.x = s * my - c * mx;
    out.z = c * my + s * mx;
    return out;
  }

  /**
   * @param ctrl    the CharacterController
   * @param look    { dx, dy, zoom } from input.consumeLook()
   * @param moving  whether the player is pushing a direction
   */
  update(dt, ctrl, look, moving) {
    this.time += dt;
    // ---- manual look (sitting, it turns the bench's view, a little way)
    if (this.seat) {
      const S = this.seen, lim = (v, m) => Math.max(-m, Math.min(m, v));
      S.turn = lim(S.turn - look.dx * 0.004, SIT.turn); S.tip = lim(S.tip + look.dy * 0.003, SIT.tip);
    } else if (look.dx || look.dy) {
      this.yaw -= look.dx * 0.006;
      this.pitch = Math.min(1.2, Math.max(-0.05, this.pitch + look.dy * 0.004));
      this.lastLook = this.time;
    }
    if (look.zoom && !this.seat) this.dist = Math.min(14, Math.max(4, this.dist * Math.exp(look.zoom * 0.0012)));

    // ---- auto framing (only once the player has let go of the view)
    const sp = ctrl.speed, p = ctrl.pos, v = ctrl.vel;
    const idle = this.time - this.lastLook;
    let pitchT = 0.32, extraT = 0;
    // height above the terrain below (high up = look down a little more, from further back)
    const gy = this.level.groundAt(p.x, p.z, p.y);
    const high = p.y - (Number.isFinite(gy) ? gy : (this.level.waterY ?? 0));
    if (high > 2.2) { pitchT = 0.46; extraT += Math.min(2, (high - 2.2) * 0.35 + 0.8); }

    // climbing round a tree: look straight in at the trunk from outside the
    // spiral and orbit with the player, so stick left/right is along the ledge
    let hub = null, hd = Infinity;
    for (const h of this.hubs()) {
      const d = Math.hypot(h.x - p.x, h.z - p.z);
      if (d < (h.orbit || 2.5) + 2.2 && p.y > h.base + 0.6 && !(p.y > h.top) && d < hd) { hub = h; hd = d; }
    }
    // on an ice slide (slide.js): from behind and above, looking down the way it runs
    const ride = ctrl.ride;
    if (ride) hub = null;
    else { this.rideSide = 0; this.rideHead = null; }
    // on a ladder (ladders.js): from behind, square to the wall
    // (and swimming up a waterfall, the same: swim.js)
    const ladder = ctrl.ladder || ctrl.swim;
    if (ladder) hub = null;
    // on a vine (vines.js), and in the air after it: side-on
    if (ctrl.vine) this.swing = ctrl.vine.v;
    else if (this.swing && (ctrl.grounded || ladder || ride)) this.swing = null;
    const vine = this.swing;
    if (vine) hub = null;
    // on a boulder run (run.js): behind and above, looking down the gully (its numbers are the run's own: run.tune;
    // down its plunge, as on an ice slide)
    const run = ctrl.run?.state === 'plunge' ? null : ctrl.run, chase = run?.tune || ASHORE.chase;
    if (run) hub = null;
    // (off a run's plunge, the view is out to the side of the fall and the trough turns away at its foot: it comes
    // round behind you over a second or so, not at the run's own rate, so the hand-over is one movement and no lurch)
    if (ctrl.run?.state === 'plunge') this.runIn = 0;
    else if (run) this.runIn += dt;
    else this.runIn = Infinity;
    this.shake = run ? chase.shake * run.close ** 1.5 : 0;
    const face = hub || ride || ladder || vine || run ? null : this.faceAt(p);
    // in an arena (the Yeti's plateau): a second subject to keep in shot, eased in and out
    const arena = hub || ride || ladder || vine || run || face ? null : this.level.arena?.at(p) || null;
    if (arena) this.focus = arena;
    this.arenaK = damp(this.arenaK, arena ? 1 : 0, 1.8, dt);
    const A = this.arenaK > 0.01 && this.focus ? this.focus : null;
    if (A) {
      // behind you and turned towards him (all the way once you're a few metres off, so he never slips out of the
      // side; quicker on a phone held upright, whose picture is narrow, and from higher up there: looking down, he
      // comes down out from under the cards at the top)
      const tall = this.camera.aspect < 1;
      const fx = A.x - p.x, fz = A.z - p.z, d = Math.hypot(fx, fz), w = this.arenaK * smooth((d - 1.5) / 3);
      if (idle > 0.6 && w > 0) this.yaw += wrap(Math.atan2(fx, fz) - this.yaw) * (1 - Math.exp(-(tall ? 7 : 3) * w * dt));
      pitchT += ((A.pitch ?? (tall ? 0.62 : 0.42)) - pitchT) * this.arenaK;
      extraT += this.arenaK * (2.2 + (tall ? 2.6 : 0) + (A.tall ? 1.4 : 0));
    }
    if (run) {
      // (no dragging the view round on a run: it comes straight back)
      const C = chase.cam, want = run.back ? run.heading + Math.PI : run.look, ease = smooth(this.runIn / HAND_OVER);
      this.yaw += wrap(want - this.yaw) * (1 - Math.exp(-(run.back ? C.turn : C.follow * (0.2 + 0.8 * ease)) * dt));
      pitchT = C.pitch + (C.close - C.pitch) * run.close - (run.back ? C.pitch - C.back : 0);
      this.pitch = damp(this.pitch, pitchT, 4, dt);
      extraT = C.extra + C.loom * run.close;
      this.lastLook = this.time;
    } else if (vine) {
      // arriving: the side nearer the view we had, and come round to it; a drag is kept
      if (this.hub !== vine) {
        const along = Math.atan2(vine.dx, vine.dz), d = wrap(this.yaw - along);
        const side = this.hub?.grip ? Math.sign(wrap(this.vineYaw - along)) || 1 : Math.abs(d) < 0.6 && vine.view ? vine.view : d >= 0 ? 1 : -1;
        this.hub = vine; this.vineYaw = along + side * Math.PI / 2; this.hubOff = wrap(this.yaw - this.vineYaw); this.hubManual = false;
      }
      if (look.dx) { this.hubOff = wrap(this.yaw - this.vineYaw); this.hubManual = true; }
      else if (!this.hubManual) this.hubOff = damp(this.hubOff, 0, 4, dt);
      this.yaw = this.vineYaw + this.hubOff;
      pitchT = 0.2; extraT = ASHORE.vine.pull + Math.min(2.5, vine.grip * 0.4);
      if (idle > 0.6) this.pitch = damp(this.pitch, pitchT, 3, dt);
    } else if (ladder) {
      // arriving: start from the view we had and come round; a drag is kept
      if (this.hub !== ladder.l) { this.hub = ladder.l; this.hubOff = wrap(this.yaw - ladder.yaw); this.hubManual = false; }
      if (look.dx) { this.hubOff = wrap(this.yaw - ladder.yaw); this.hubManual = true; }
      else if (!this.hubManual) this.hubOff = damp(this.hubOff, 0, 4.5, dt);
      this.yaw = ladder.yaw + this.hubOff;
      // the more of the ladder there is above you, the further back
      pitchT = 0.34; extraT = Math.min(3.6, Math.max(0.8, (ladder.l.y1 - p.y) * 0.45));
      if (idle > 0.6) this.pitch = damp(this.pitch, pitchT, 3, dt);
    } else if (ride) {
      // Where the ice is steep, "behind" is inside it: swing out to one side and a little ahead, and look
      // back across the fall. As it runs out, come round behind again, unhurried: the view follows the way
      // the slide runs on the whole (rideHead), not each bend of it
      const u = Math.min(1, Math.max(0, (ride.steep - 0.5) / 0.35));
      this.rideSide = Math.max(u * u * (3 - 2 * u), this.rideSide - dt * 0.8);
      this.rideHead = this.rideHead == null ? ride.heading : this.rideHead + wrap(ride.heading - this.rideHead) * (1 - Math.exp(-2.5 * dt));
      if (idle > 0.6) {
        this.yaw += wrap(this.rideHead - 1.7 * this.rideSide - this.yaw) * (1 - Math.exp(-4.5 * dt));
        this.pitch = damp(this.pitch, 0.5 + 0.3 * ride.steep * (1 - this.rideSide), 5, dt);
      }
      pitchT = this.pitch; extraT = 1.5 + 3 * this.rideSide;
    } else if (hub && hd > 0.8) {
      const inward = Math.atan2(hub.x - p.x, hub.z - p.z);
      // arriving: start from the view we had and ease round; a drag is kept
      if (this.hub !== hub) { this.hub = hub; this.hubOff = wrap(this.yaw - inward); this.hubManual = false; this.lead = 0; }
      if (look.dx) { this.hubOff = wrap(this.yaw - inward - this.lead); this.hubManual = true; }
      else if (!this.hubManual) this.hubOff = damp(this.hubOff, 0, 2.2, dt);
      // no lag: if the view trailed behind, "left" would point a little off the
      // ledge and walk the player slowly outward
      // ...and a touch ahead of the player's own turning: the explorer takes a
      // moment to bend their run round the trunk, which would do the same
      const turning = ((p.x - hub.x) * v.z - (p.z - hub.z) * v.x) / (hd * hd); // rad/s round the trunk
      this.lead = damp(this.lead, turning * LEAD, 6, dt);
      this.yaw = inward + this.hubOff + this.lead;
      // stand further back round a big trunk, to see more of the way round
      pitchT = Math.max(pitchT, 0.5); extraT = Math.max(extraT, 1.6 + Math.min(2.4, (hub.orbit || 2.5) * 0.2));
    } else if (face) {
      // on a cliff face: out over the water, looking in at the rock; a drag is
      // kept. The way in eases round the wall's bends rather than snapping.
      if (this.hub !== face.face) { this.hub = face.face; this.faceIn = face.inward; this.hubOff = wrap(this.yaw - face.inward); this.hubManual = false; }
      this.faceIn += wrap(face.inward - this.faceIn) * (1 - Math.exp(-4 * dt));
      if (look.dx) { this.hubOff = wrap(this.yaw - this.faceIn); this.hubManual = true; }
      else if (!this.hubManual) this.hubOff = damp(this.hubOff, 0, 2.2, dt);
      this.yaw = this.faceIn + this.hubOff;
      if (face.face.pitch) { pitchT = face.face.pitch; extraT = face.face.extra; }   // (inside the pagoda: lower and nearer)
      else { pitchT = Math.max(pitchT, 0.38); extraT = Math.max(extraT, 2.6); }
    } else if (moving && sp > 0.6 && idle > 0.6 && !A) {
      this.hub = null;
      // swing in behind the direction of travel
      const heading = Math.atan2(v.x, v.z);
      const off = wrap(heading - this.yaw);
      // walking straight at the camera shouldn't spin it round
      if (Math.abs(off) < 2.3) this.yaw += off * (1 - Math.exp(-(0.8 + 2.4 * Math.min(1, sp / 4.5)) * dt));
    }
    // in an air bell: once you stand still, round (or up) to a view with room; one you dragged to is where it looks from
    if (this.pocket) {
      if (moving || this.pushing || idle < 1.2) this.pocketView = null;
      else {
        // (looked for again now and then if it has turned out to have no room)
        this.pocketFor += dt;
        if (this.pocketFor > 0.6 && this.cur < this.bellRoom() * 0.7) this.pocketView = null;
        if (!this.pocketView) { this.pocketView = this.bellView(this.bellRoom(), p); this.pocketFor = 0; }
        const V = this.pocketView;
        this.yaw += wrap(V.yaw - this.yaw) * (1 - Math.exp(-BELL.rate * dt));
        this.pitch = damp(this.pitch, V.pitch, BELL.rate, dt);
      }
    } else this.pocketView = null;
    this.pocketK = damp(this.pocketK, this.pocket ? 1 : 0, BELL.rate, dt);
    // pushing a boulder (boulders.js): back a little, to see its seat
    if (ctrl.push) extraT += ASHORE.boulder.pull;
    if (!hub && !face && !ladder && !vine) this.hub = null;
    if (idle > 1.2 && !run && !this.pocketView) this.pitch = damp(this.pitch, pitchT, 1.4, dt);
    this.extra = damp(this.extra, extraT, ride || run ? 4 : 1.5, dt);

    // ---- follow target: head height plus a little look-ahead (a long one on a run, so you sit low in the view)
    // (on a vine: none, and more at the middle of the swing than at you, so the view holds still while you go across it;
    // with the boulder on your heels the view comes back to take it in;
    // a phone held upright looks less far ahead, or you would be down under your own thumbs)
    const held = ctrl.vine ? 0.6 : 0, drift = vine ? 0 : 0.22;
    const lead = run && !run.back ? chase.cam.ahead * (this.camera.aspect < 1 ? chase.cam.tall : 1) - chase.cam.behind * run.close : 0;
    const ax = ctrl.vel.x * drift + Math.sin(this.yaw) * lead, az = ctrl.vel.z * drift + Math.cos(this.yaw) * lead;
    this.ahead.x = damp(this.ahead.x, ax, 3, dt);
    this.ahead.z = damp(this.ahead.z, az, 3, dt);
    // (where the explorer is drawn, between physics steps, so the view doesn't stutter)
    const t = this.target, at = ctrl.drawn();
    // (in an arena, a little of the way towards its second subject, so you sit low and he is in the middle;
    // further on a phone held upright, which looks down from higher up, or he'd be under the cards at the top)
    const lean = A ? (A.lean ?? (this.camera.aspect < 1 ? 0.36 : 0.22)) * this.arenaK : 0;
    const ox = A ? (A.x - at.x) * lean : 0, oz = A ? (A.z - at.z) * lean : 0;
    t.x = damp(t.x, at.x + this.ahead.x + ox + (held ? (vine.x - at.x) * held : 0), held ? 5 : 14, dt);
    t.z = damp(t.z, at.z + this.ahead.z + oz + (held ? (vine.z - at.z) * held : 0), held ? 5 : 14, dt);
    // height: on the ground (or a slide, or a ladder) it follows the feet; in the air it holds
    // the ground you left, so a hop doesn't bob the view, and moves only to keep
    // you in frame: below that ground, or thrown more than camHold above it
    // (on a vine it keeps the height of the bottom of the swing)
    if (ctrl.grounded || ride || ladder || run) this.floorY = at.y;
    else if (ctrl.vine) this.floorY = vine.y - vine.grip - ASHORE.vine.hang;
    const keep = Math.max(at.y - ASHORE.feel.camHold, Math.min(this.floorY, at.y));
    t.y = damp(t.y, keep + this.headHeight + BELL.up * this.pocketK, 8, dt);

    // ---- pull in when something solid blocks the view (thin things don't count)
    let full = this.dist + this.extra;
    if (this.pocketK > 0.001) full += (Math.min(full, this.bellRoom()) - full) * this.pocketK;
    // something solid overhead where the camera wants to be (a bough, the turn
    // above): come down under it rather than pull in against its underside
    // (a cave's roof is lower than a bough)
    const up = this.clear(this.offsetDir(this.pitch), full + 0.3);
    const over = up.hit && up.point.y > t.y + (up.lining ? 0.45 : 1.2);
    this.duck = damp(this.duck, over ? 1 : 0, over ? 6 : 2, dt);
    // among houses: up over a wall close behind, rather than in on top of you
    const streets = !!this.level.streets;
    if (streets) { const l = this.wantLift(full); this.lift = damp(this.lift, l, l > this.lift ? STREET.up : STREET.down, dt); }
    const dir = this.offsetDir();
    const hit = streets ? this.pastShoulder(dir, full + 0.3, dt) : this.clear(dir, full + 0.3);
    const want = hit.hit ? Math.max(streets || hit.lining ? STREET.least : 1.4, hit.dist - (streets ? 0 : 0.4)) : full;
    this.cur = want < this.cur ? damp(this.cur, want, 10, dt) : damp(this.cur, want, 2.5, dt);
    // (easing in, it would be inside the wall for a moment: from there you see the back of everything)
    if (streets || hit.lining) this.cur = Math.min(this.cur, want);
    this.place();
    if (this.seen) this.seeSeat(dt);
  }

  /** What stops the view out along `dir` from the target within `far` m: raycast's { hit, dist, point }, or on a level with caves the rock as it is drawn round them (`lining`), whichever is nearer. */
  clear(dir, far) {
    const t = this.target, hit = raycast(this.solidView(), t, dir, far), rock = this.level.lining;
    if (!rock) return hit;
    for (let d = 0.8; d < Math.min(far, hit.dist); d += 0.1) {
      const x = t.x + dir.x * d, y = t.y + dir.y * d, z = t.z + dir.z * d;
      // (raycast's distance is shortened by 0.4 for its thin walls: this is where the picture itself is clear)
      if (rock(x, y, z)) return { hit: true, dist: d + 0.3, point: { x, y, z }, lining: true };
    }
    return hit;
  }

  /**
   * Among houses, looking out along `dir` with `plain` metres of room straight behind you: the step aside that looks past
   * your shoulder, { side (1: right), across, up } in metres. It goes to the side with more room and nobody standing where it
   * would look from (level.company: a town's people), or to `only` that one, and only as far as still leaves it the room it had.
   */
  aside(dir, far, plain, only = 0) {
    const t = this.target, tall = this.camera.aspect < 1, rx = -Math.cos(this.yaw), rz = Math.sin(this.yaw);   // (across the picture, to the right)
    const k = smooth((SHOULDER.from - Math.max(STREET.least, plain)) / (SHOULDER.from - SHOULDER.all));
    if (!k) return { side: only || 1, across: 0, up: 0 };
    const room = (e) => Math.max(0, raycast(this.solidView(), t, { x: rx * e, y: 0, z: rz * e }, SHOULDER.side + SHOULDER.keep).dist - SHOULDER.keep);
    const half = Math.max(plain, STREET.least) * Math.tan(((this.camera.fov || 60) * Math.PI) / 360) * this.camera.aspect;
    const up = k * (tall ? SHOULDER.tall : SHOULDER.up), most = k * Math.min(SHOULDER.side, SHOULDER.across * half), folk = this.level.company?.() || [];
    const step = (side) => {
      const across = Math.min(most, room(side)), ex = t.x + dir.x * plain + rx * side * SHOULDER.side, ez = t.z + dir.z * plain + rz * side * SHOULDER.side;
      if (folk.some((F) => Math.hypot(F.x - ex, F.z - ez) < 1.1)) return { side, across: 0, up: 0 };
      const f = [1, 0.6, 0.3].find((q) => this.clearWay(dir, far, { x: t.x + rx * side * across * q, y: t.y + up * q, z: t.z + rz * side * across * q }).dist >= Math.min(plain, SHOULDER.all) - 0.1) || 0;
      return { side, across: across * f, up: up * f };
    };
    if (only) return step(only);
    const R = step(1), L = step(-1);
    return L.across > R.across + 0.05 ? L : R;
  }

  /** Among houses: how far out along `dir` it can stand (as clearWay), once it has stepped aside (`past`, eased by `dt`) for want of room. */
  pastShoulder(dir, far, dt) {
    const P = this.past, t = this.target, plain = this.clearWay(dir, far);
    if (Math.abs(P.s) < 0.02) P.side = P.want;
    const A = P.rise ? { side: P.side, across: 0, up: 0 } : this.aside(dir, far, plain.dist, P.side);
    if (!A.up && Math.abs(P.s) < 0.01 && P.y < 0.01) { P.x = P.y = P.z = P.s = 0; return plain; }
    const ease = 1 - Math.exp(-SHOULDER.rate * dt);
    P.s += (A.side * A.across - P.s) * ease;
    P.y += (A.up - P.y) * ease;
    P.x = -Math.cos(this.yaw) * P.s; P.z = Math.sin(this.yaw) * P.s;
    return this.clearWay(dir, far, { x: t.x + P.x, y: t.y + P.y, z: t.z + P.z });
  }

  /**
   * Among houses: how far to raise the view (rad) to stand STREET.room back (or `full`, if nearer): the least that will do,
   * else the most there is where that is worth it, else not at all. Where it can look past your shoulder instead, it needn't go so high.
   */
  wantLift(full) {
    const base = this.pitch * (1 - 0.75 * this.duck), room = Math.min(STREET.room, full);
    const clear = (p) => this.clearWay(this.offsetDir(p), room).dist;
    // (whether it looks past your shoulder or over your head is settled here for both, and it takes more to change its mind than to keep to it)
    const low = clear(base), P = this.past, enough = STREET.beside + (P.rise ? 0.12 : -0.06);
    const beside = (p, d) => { const A = this.aside(this.offsetDir(p), room, d); P.want = A.side; return this.camera.aspect >= 1 && A.across > enough; };
    let best = base, most = low, p = base + STREET.step;
    const rise = (top) => { for (; most < room - 1e-3 && p <= top; p += STREET.step) { const d = clear(p); if (d > most + 0.2) { best = p; most = d; } } };
    if (beside(base, low)) rise(STREET.top);
    // (no room beside you, or none left once it has risen a little)
    if (!beside(best, most)) { rise(STREET.over); P.rise = this.camera.aspect >= 1 && best - base > STREET.step; } else P.rise = false;
    // (right up against a wall there is no room at all where it is: then anything is better)
    return low > STREET.pinned && most < Math.min(STREET.worth, room) ? 0 : best - base;
  }

  /**
   * Among houses: how far out along `dir`, up to `far`, the camera can stand with the whole near edge of its
   * picture clear, not only the middle ({ hit, dist }, as raycast's), from the target or from `t`.
   */
  clearWay(dir, far, t = this.target) {
    // (looking down, the picture's edge leans back towards the wall behind)
    const view = this.solidView(), near = STREET.near - 0.2 * Math.abs(dir.y), first = raycast(view, t, dir, far - near);
    let dist = first.dist, hit = first.hit;
    const sx = -Math.cos(this.yaw) * STREET.wide, sz = Math.sin(this.yaw) * STREET.wide;
    for (const e of [-1, 1]) {
      const d = { x: dir.x * dist + sx * e, y: dir.y * dist, z: dir.z * dist + sz * e }, l = Math.hypot(d.x, d.y, d.z);
      const side = raycast(view, t, d, l);
      if (side.hit) { hit = true; dist *= side.dist / l; }
    }
    return { hit, dist: dist + near };
  }

  /** In an air bell: how far back it stands, by the shape of the picture and the player's own zoom (m). */
  bellRoom() { return (this.camera.aspect < 1 ? BELL.tall : BELL.room) * (this.dist / 7.5); }

  /** From the target out to the camera. By default at the ducked pitch (see `duck`), raised among houses (`lift`). */
  offsetDir(pitch = this.pitch * (1 - 0.75 * this.duck) + this.lift) {
    const cp = Math.cos(pitch);
    return { x: -Math.sin(this.yaw) * cp, y: Math.sin(pitch), z: -Math.cos(this.yaw) * cp };
  }

  place() {
    const T = this.target, P = this.past, t = { x: T.x + P.x, y: T.y + P.y, z: T.z + P.z }, d = this.offsetDir(), cam = this.camera;
    let x = t.x + d.x * this.cur, y = t.y + d.y * this.cur, z = t.z + d.z * this.cur;
    let g = this.level.groundAt(x, z, y);
    // (under the lip of a cave's mouth it is the cave's floor it stays above, and not the hill over it)
    if (y < g && this.level.lining) g = this.level.groundAt(x, z, T.y - this.headHeight);
    const floor = Math.max(Number.isFinite(g) ? g : -Infinity, this.level.waterY ?? 0) + 0.3;
    if (y < floor) y = floor;
    // (under water it stays under the sea's top: level.ceiling, a dive's)
    if (this.level.ceiling != null && y > this.level.ceiling) y = this.level.ceiling;
    // (the boulder's rumble: a small quick shudder, up and down more than side to side)
    const k = this.shake, w = this.time * 47;
    if (k > 0) { x += Math.sin(w * 1.3) * k * 0.5; y += Math.sin(w) * k; }
    cam.position.set(x, y, z);
    cam.lookAt(t.x, t.y + (k > 0 ? Math.sin(w + 1) * k * 0.6 : 0), t.z);
  }
}
