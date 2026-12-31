// The mountain behind Saltmarsh, from the console (debug.js): `tidewake.debug.eruption()`
// jumps to a stage, and `tidewake.debug.evacuate()` is the test pilot that sails the whole
// run and says what each trip cost. The damage targets in docs/feature-plan.md (Phase 13,
// "Damage by hull") are tuned with it, as debug.cross() tunes the Reach.
// `tidewake.debug.oldSaltmarsh()` goes ashore on what is left of the town (ashore/saltmarsh.js).
//
// The pilot sails the real boat through the real game, one of two ways:
//   well    dodges every fireball it is shown (the helm wayOut gives), reefs in rough
//           water, and meets the great wave bow-on and reefed before turning back
//   badly   straight lines under full sail, and the great wave from astern
// Sailed well, it sees a ring only `react` seconds after it appears (0.6 by default: a
// player's eye and hand), so the tightest volleys can still catch it.
// `tidewake.debug.refugees()` is for what comes after: the town's quests and its four looks.
// Its own dice are seeded, so the same call gives the same run. The fishermen's patch
// between trips is not counted: what it reports is everything the hull took.
import { ERUPTION, ROUGH } from './config.js';
import { wayOut, sailOn, hitKind, movePort, REFUGEE_QUESTS, townStage, bellHung } from './eruption-rules.js';
import { clamp, mulberry32, wrapAngle, headingOf } from './util.js';

const DT = 1 / 60;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const tick = () => new Promise((r) => setTimeout(r, 0));

/**
 * Jump to a stage beside the dock: 'omen' (Journal IV found, docked-to-be at Saltmarsh),
 * 'call' (at sea, in sight of the smoke), 1 | 2 | 3 (the run, at the start of that trip),
 * 'done' (the end of the run: the beach and the moved port), 'none' (all of it undone).
 */
export function jumpTo(g, what, journals) {
  const er = g.eruption, E = er.E, A = er.from;
  if (g.paused) g.setPaused(false);
  if (g.mode === 'title') g.beginSailing();
  if (g.mode === 'docked') g.setSail();
  if (what === 'omen') {
    if (!er.rumbling) journals(4);
    Object.assign(E, { stage: 'omen', trip: 0, you: 0, sable: 0 });
    er.load();
    g.placeAtDock(A);
  } else if (what === 'none') {
    Object.assign(E, { stage: 'none', trip: 0, you: 0, sable: 0, quests: 0 });
    er.load();
  } else if (what === 'call') {
    Object.assign(E, { stage: 'none', trip: 0, you: 0, sable: 0 });
    er.load();
    const D = A.dock, a = Math.atan2(D.z - A.z, D.x - A.x), P = g.world.nearestWater(D.x + Math.cos(a) * 1400, D.z + Math.sin(a) * 1400, -8);
    g.boat.place(P.x, P.z, headingOf(D.x - P.x, D.z - P.z));
    g.streamer.buildAll(P.x, P.z);
    er.call(null);
  } else if (what === 1 || what === 2 || what === 3) {
    Object.assign(E, { stage: 'run', trip: what, you: ERUPTION.carry * (what - 1), sable: ERUPTION.carry * (what - 1) });
    er.load();
  } else if (what === 'done') {
    if (E.stage !== 'run') jumpTo(g, 3);
    const r = er.run;
    E.you = E.you || ERUPTION.people / 2; E.sable = ERUPTION.people - E.you;
    r.pLanded = r.sLanded = 3;
    er.checkDone();
  } else throw new Error("eruption('omen' | 'call' | 1 | 2 | 3 | 'done' | 'none'), or no argument for where it stands.");
  g.boat.speed = 0;
  g.dockCooldown = 0;
}

/** Where it stands: the stage, the count, the run's moving parts, both docks. */
export function standing(g) {
  const er = g.eruption, r = er.run, A = er.from, B = er.to, round = (v) => Math.round(v);
  const at = (D) => ({ x: round(D.x), z: round(D.z) });
  return {
    ...er.E, rumbling: er.rumbling, nextRumble: er.timer == null ? null : round(er.timer), talk: er.portNote(g.dockedIsland || A)?.title || null,
    run: r.active ? { aboard: r.aboard, yourLoads: r.pLanded, sableLoads: r.sLanded, sable: r.sable?.phase, ash: Math.round(r.ash * 100) / 100, fireballs: r.fire.shots.length, waveDone: r.slid, holding: r.op?.kind || null } : null,
    ports: g.world.ports.map((P) => P.name), dock: { island: `${A.name} (${A.id})`, ...at(A.dock) }, jetty: { island: `${B.name} (${B.id})`, ...at(B.dock) },
    crossing: round(dist(A.dock, B.dock)),
  };
}

/**
 * The refugees' quests and the new town (eruption-quests.js), once the mountain is done:
 * 0-5 = that many quests done (whichever was under way is dropped, the town is drawn at
 * that look, and the next quest is on the board today); 'crate' = the boat beside the
 * nearest crate still afloat, slow enough to fish it out; no argument = where it stands.
 */
export function refugees(g, what) {
  const er = g.eruption, T = er.refugees, E = er.E, Qs = g.quests;
  if (what != null && E.stage !== 'done') throw new Error("The mountain isn't done: await eruption('done') first, and close its cards.");
  if (Number.isInteger(what)) {
    Qs.Q.active = Qs.Q.active.filter((q) => !q.refugee);
    Qs.Q.done = Qs.Q.done.filter((id) => !String(id).startsWith('refugee.'));
    E.quests = Math.max(0, Math.min(REFUGEE_QUESTS.length, what));
    E.day = (g.state.day || 1) - ERUPTION.quests.after;
    Qs.syncHold();
    Qs.version++;
    T.grow();
    if (g.mode === 'docked') g.ui.refreshPort?.();
  } else if (what === 'crate') {
    const q = T.quest, S = T.spots(), b = g.boat.pos;
    if (q?.type !== 'gather' || q.state !== 'active') throw new Error("Take 'What floats' at New Saltmarsh's board first (refugees(0), dock there, accept).");
    if (g.mode === 'docked') g.setSail();
    const left = S.map((p, i) => ({ ...p, i })).filter((p) => !q.got.includes(p.i)).sort((p, r) => dist(p, b) - dist(r, b))[0];
    g.boat.place(left.x - 6, left.z, 0);
    g.boat.speed = 0;
    g.dockCooldown = 0;
    g.streamer.buildAll(left.x, left.z);
  } else if (what != null) throw new Error("refugees(0-5 | 'crate'), or no argument for where it stands.");
  const q = T.quest, C = T.card(er.to);
  return {
    done: E.quests, day: E.day, today: g.state.day || 1, look: townStage(E.stage === 'done' ? E.quests : 0), bell: bellHung(E),
    board: C ? { quest: C.id, state: C.state, gold: C.gold, status: C.status } : null,
    quest: q ? { id: q.refugee, type: q.type, state: q.state, got: q.got?.length, tracker: Qs.target(q)?.label } : null,
    crates: q?.type === 'gather' ? T.spots().map((p, i) => ({ x: Math.round(p.x), z: Math.round(p.z), aboard: q.got.includes(i) })) : undefined,
    hold: g.state.hold.map((h) => h.name),
  };
}

/**
 * The test pilot: sails the whole run from the call and says what it cost.
 * opts: badly (false), seed (1), react (seconds before it sees a ring, 0.6), max (seconds
 * of game time before giving up, 1500).
 * Async: it yields to the browser now and then so the fades and cards can play.
 */
export async function evacuate(g, opts = {}) {
  const er = g.eruption, r = er.run, b = g.boat, badly = !!opts.badly, rng = mulberry32(opts.seed ?? 1);
  if (g.ui.isFoundOpen) g.ui.closeFound('later');
  jumpTo(g, 'call');
  // in sight of the dock: the run starts as she sails in
  const D = er.from.dock, a = Math.atan2(D.z - er.from.z, D.x - er.from.x);
  b.place(D.x + Math.cos(a) * 420, D.z + Math.sin(a) * 420, headingOf(-Math.cos(a), -Math.sin(a)));
  g.streamer.buildAll(b.pos.x, b.pos.z);
  g.state.health = b.maxHealth;
  g.state.dayT = 0.45;
  if (g.seaEvents) { g.seaEvents.clear(); g.seaEvents.timer = 1e9; }
  g.rough.clear(); g.rough.rng = mulberry32((opts.seed ?? 1) * 7 + 3);
  const trips = [0, 1, 2, 3].map(() => ({ fire: 0, wave: 0, sea: 0, other: 0, hits: 0, nears: 0, sunk: 0, shots: 0 }));
  const realDamage = g.damage, tiller = g.input.tiller, day = g.state.dayT, realThrow = r.throw;
  const seen = new WeakMap(), react = opts.react ?? 0.6;
  r.throw = function (S) { trips[g.state.eruption.trip || 3].shots++; return realThrow.call(this, S); };
  let t = 0, dodge = null, waveTurn = 0;
  g.damage = (amount, kind) => {
    const before = g.state.health, T = trips[g.state.eruption.trip || 3];
    realDamage.call(g, amount, kind);
    const took = before - g.state.health;
    if (kind === 'fire' || kind === 'fireNear') { T.fire += took; T[kind === 'fire' ? 'hits' : 'nears']++; }
    // a wave's blow (rough-water.js strike: 'rough' when met bow-on, a share of the hull in one go)
    else if (kind === 'rogue' || kind === 'rogueSail' || (kind === 'rough' && amount > b.maxHealth * 0.01)) T.wave += took;
    else if (kind === 'rough' || kind === 'storm') T.sea += took;   // the battering and the bow's slams
    else T.other += took;                                          // the shore and rocks
  };
  const sunkBefore = () => g.rescuing;
  try {
    let n = 0, wasRescuing = false;
    while (t < (opts.max || 1500)) {
      if (g.ui.isStoryOpen) g.ui.storyStep(Infinity);
      if (g.ui.isFoundOpen) g.ui.closeFound('later');
      if (g.state.eruption.stage === 'done') break;
      if (sunkBefore() && !wasRescuing) trips[g.state.eruption.trip].sunk++;
      wasRescuing = sunkBefore();
      g.state.dayT = day;
      if (r.active && g.mode === 'sailing' && !r.op) {
        if (r.rng !== rng) r.rng = rng;
        for (const S of r.fire.shots) if (!seen.has(S)) seen.set(S, t);
        const visible = (S) => t - seen.get(S) >= react;
        steer(g, r, badly, visible, (d) => { dodge = d; }, () => dodge, (w) => { waveTurn = w; }, () => waveTurn);
      }
      g.update(DT);
      t += DT;
      if (++n % 900 === 0) await tick();
      if (g.mode === 'wrecking' || g.mode === 'docked' || er.ending) await tick();
    }
  } finally {
    g.damage = realDamage; g.input.tiller = tiller; delete r.throw;
  }
  while (er.ending) { if (g.ui.isStoryOpen) g.ui.storyStep(Infinity); await new Promise((res) => setTimeout(res, 100)); }
  if (g.ui.isStoryOpen) g.ui.storyStep(Infinity);
  const hull = b.maxHealth, pct = (v) => Math.round((v / hull) * 1000) / 10;
  const per = trips.slice(1).map((T, i) => ({ trip: i + 1, lost: pct(T.fire + T.wave + T.sea + T.other), fire: pct(T.fire), wave: pct(T.wave), sea: pct(T.sea), other: pct(T.other), hits: T.hits, nears: T.nears, sunk: T.sunk, shots: T.shots }));
  return {
    sailed: badly ? 'badly' : 'well', hull: g.state.upgrades.hull, keel: g.upv.keel,
    lost: Math.round(per.reduce((s, T) => s + T.lost, 0) * 10) / 10, sunk: per.reduce((s, T) => s + T.sunk, 0),
    trips: per, seconds: Math.round(t), done: g.state.eruption.stage === 'done', you: g.state.eruption.you, sable: g.state.eruption.sable,
  };
}

/** One frame at the helm: where to go, how much sail, and (sailed well) the dodge and the wave. */
function steer(g, r, badly, visible, setDodge, getDodge, setWave, getWave) {
  const b = g.boat, p = b.pos, want = r.step(), target = { x: want.x, z: want.z }, d = dist(p, target);
  let head = headingOf(target.x - p.x, target.z - p.z), sail = 2;
  if (!badly && g.sea.rough > ROUGH.warn) sail = 1;
  // coming alongside: ease off, and take them aboard or put them ashore once slow enough
  if (d < 75) sail = b.speed > 3.5 ? 0 : 1;
  if (d < 40) sail = b.speed > 2 ? 0 : 1;
  if (d < ERUPTION.dock) {
    const ix = r.interaction(p.x, p.z, b.speed);
    if (ix?.action) ix.action();
  }
  // the great wave: sailed well, bow into it under reefed sail until it has passed
  const W = g.rough.wave;
  if (W && W.passed === false) {
    if (!badly) { head = Math.atan2(-W.dx, -W.dz); sail = 1; setWave(1); }
  } else if (getWave()) setWave(0);
  // fireballs: sailed well, take the helm that clears every shot that would land on her
  let helm = null;
  if (!badly) {
    const at = { x: p.x, z: p.z, heading: b.heading, speed: Math.max(0, b.speed) }, here = {};
    const shots = r.fire.shots.filter(visible).map((S) => ({ x: S.x, z: S.z, t: Math.max(0.05, S.t) }))
      .filter((S) => { sailOn(at, 0, S.t, g.upv.rudder, r.loaded, here); return hitKind(Math.hypot(here.x - S.x, here.z - S.z) - ERUPTION.clear) !== null; });
    const D = getDodge();
    if (shots.length) {
      const k = wayOut(at, shots, g.upv.rudder, r.loaded, D?.steer || 1, 0);
      if (k != null) setDodge({ steer: k, until: Math.max(...shots.map((S) => S.t)) });
    }
    const now = getDodge();
    if (now) { now.until -= DT; if (now.until <= 0) setDodge(null); else helm = now.steer; }
  }
  g.input.tiller = helm ?? clamp(wrapAngle(b.heading - head) * 2.5, -1, 1);
  b.sailLevel = sail;
}

/** The mountain woken and the port moved, at once and with nothing played, if it hadn't: aboard and at sea. */
export async function wake(g) {
  const er = g.eruption, E = er.E, A = g.ashore;
  if (E.stage === 'done') return;
  if (A.active) await A.leave();
  if (g.paused) g.setPaused(false);
  if (g.mode === 'title') g.beginSailing();
  if (g.mode === 'docked') g.setSail();
  Object.assign(E, { stage: 'done', trip: 0 });
  er.load();
  movePort(g.state);
}

/**
 * Old Saltmarsh, the level (ashore/saltmarsh.js): ashore on it, at its rowboat, with the mountain
 * already woken and the tempered chain fitted if they weren't. `at`: one of the refugees' quests'
 * spots (seeds | charts | tools | bell) or a lantern's id (os-l0 to os-l5) stands you a step from it.
 * `api`: debug.js's own helpers (refit, ashore). Says where you are, the spots and what waits at them.
 */
export async function oldSaltmarsh(g, api, at) {
  const A = g.ashore, I = g.eruption.from, round = (n) => Math.round(n * 10) / 10;
  await wake(g);
  if (!g.refits.holds(I)) api.refit(3);
  if (!A.active || A.island !== I) {
    if (A.active) await A.leave();
    await api.ashore(I.id);
  }
  const L = A.level, ctl = A.ctl, spot = L.questSpots?.[at], lamp = L.checkpoints.find((c) => c.id === at);
  if (at != null && !spot && !lamp) return `oldSaltmarsh(${JSON.stringify(at)}): try ${Object.keys(L.questSpots).join(', ')} or a lantern, ${L.checkpoints.map((c) => c.id).join(', ')}.`;
  const to = spot ? { x: spot.x, y: spot.y, z: spot.z + 1.5 } : lamp ? { x: lamp.x + 0.8, y: lamp.y, z: lamp.z + 0.8 } : null;
  if (to) { ctl.teleport(to.x, to.y + 0.1, to.z, Math.PI); A.cam.snap(ctl, Math.PI); A.lastGroundY = ctl.pos.y; }
  const p = ctl.pos;
  return {
    island: `${I.name} (${I.id})`, me: { x: round(p.x), y: round(p.y), z: round(p.z), grounded: ctl.grounded }, prompt: A.prompt,
    spots: Object.fromEntries(Object.entries(L.questSpots).map(([k, s]) => [k, { x: round(s.x), y: round(s.y), z: round(s.z) }])),
    waiting: (A.questItems || []).map((q) => ({ quest: q.q.id ?? q.q.title ?? q.item, spot: q.q.spot || 'vault', x: round(q.x), y: round(q.y), z: round(q.z) })),
    record: { ...A.progress(I) },
  };
}
