// The festival stalls' three games on paper (Phase 28.4a: festival-games.js), at 30, 60 and 144 frames a second. Each won by a careful
// player who acts as late as a person does, and lost by one who does nothing, who presses without looking or who guesses; the same game at
// any frame rate, on any dice the caller throws (every shuffle there is counted: the shell as likely in one place as another), nothing heard that
// audio/festival.js hasn't, and nothing in any of them that pays. The lantern dash run by the real controller through every town that can
// be walked, New Saltmarsh at each of its four looks, with the stalls, the poles, the boards and whoever you can't walk through in the
// way: done with time to spare and not too much of it, by the nearest lantern next as well as in the order they are laid in, and not at a walk, headlong, nor (but rarely) in any old order; and each town's candle
// (FESTIVAL.dash.candle) what the careful runner's time says it should be.
import { join } from 'node:path';
import { SRC, load, source } from './lib/source.mjs';
import { realWorld } from './lib/world.mjs';
import { walkedTowns } from './lib/towns.mjs';
import { laid } from './festival.mjs';

export const parts = 4;
const CAMP = 'New Saltmarsh', RATES = [30, 60, 144];
/** How much of the candle a careful runner may have left, and how often each player of the stalls' two games may win. */
const FAIR = { spare: [0.15, 0.25], careful: 0.95, hasty: 0.12 };

export default async function games(_, part) {
  const errors = [], tally = {}, expect = (ok, msg) => { if (!ok) errors.push(msg); };
  const C = await load('config.js'), G = await load('festival-games.js'), T = { expect, C, G, F: C.FESTIVAL, ...(await load('util.js')) };
  const wins = {};
  if (part.mine()) { await rules(T); steady(T); }
  // (each player at each frame rate with dice of its own, so that it is the same whichever part has it)
  let seed = 28400;
  for (const game of ['toss', 'cups']) for (const [who, [play, most, goes]] of Object.entries(players(T)[game])) for (const fps of RATES) {
    seed++;
    if (!part.mine()) continue;
    const rand = T.mulberry32(seed), N = goes;
    let won = 0;
    for (let i = 0; i < N; i++) { const g = game === 'toss' ? new G.RingToss() : new G.ThreeCups(rand); if (through(g, play(g, rand), fps).won) won++; }
    wins[`${game} ${who}`] = [won / N];
    expect(who === 'careful' ? won / N >= most : won / N <= most, `festival-games.js: at ${fps} frames a second the ${who} player wins ${((won / N) * 100).toFixed(1)}% of ${game}, ${who === 'careful' ? 'under' : 'over'} ${most * 100}%`);
  }
  const { world } = await realWorld();
  for (const J of [...(await walkedTowns(world)), ...[0, 1, 2, 3].map((stage) => ({ name: CAMP, label: `${CAMP}, look ${stage}`, stage }))]) if (part.mine()) {
    if (J.name === CAMP) { world.applyEruption(true); J.I = world.islands[C.ERUPTION.to]; }
    tally[J.label] = await dash(J, T, errors);
    if (J.name === CAMP) world.applyEruption(false);
  }
  return { errors, tally: [{ wins, towns: tally }] };
}
export function finish(tally) {
  const wins = {}, towns = Object.assign({}, ...tally.map((t) => t.towns)), pc = (v) => `${(v * 100).toFixed(v > 0 && v < 0.01 ? 1 : 0)}%`;
  for (const t of tally) for (const [k, v] of Object.entries(t.wins)) (wins[k] ||= []).push(...v);
  const left = Object.values(towns).map((t) => t.spare), any = Object.values(towns).flatMap((t) => t.any || []), lucky = any.reduce((a, b) => a + b, 0) / any.length, say = (g) => Object.entries(wins).filter(([k]) => k.startsWith(g)).map(([k, v]) => `${k.slice(g.length + 1)} ${pc(Math.min(...v))}${Math.max(...v) - Math.min(...v) > 0.004 ? `-${pc(Math.max(...v))}` : ''}`).join(', ');
  return { errors: lucky <= FAIR.hasty ? [] : [`festival-games.js: the dash is won ${pc(lucky)} of the time with the lanterns in any order, over ${pc(FAIR.hasty)}`], note: `ring toss won by: ${say('toss')}; three cups: ${say('cups')}; the dash in ${left.length} towns and looks: candles of ${Math.min(...Object.values(towns).map((t) => t.candle))}-${Math.max(...Object.values(towns).map((t) => t.candle))} s, ${pc(Math.min(...left))}-${pc(Math.max(...left))} of it left, the nearest lantern next up to ${Math.max(...Object.values(towns).map((t) => t.nearest)).toFixed(0)} s, won in any order ${pc(lucky)} of the time` };
}

/** Game `g` played to its end by `play` at `fps` frames a second: how it ended, with everything heard (`heard`: [when, cue]). */
function through(g, play, fps, heard = null) {
  const dt = 1 / fps;
  for (let n = 0; !g.over && n < fps * 300; n++) { const input = play(dt), cues = g.update(dt, input); if (heard) for (const c of cues) heard.push([(n + 1) * dt, c]); }
  return g.over || { won: false, n: -1, time: Infinity };
}

// ------------------------------------------------------------------ who plays
// each: [what it does, the most often it may win (the least, for the careful one), how many goes of it]
function players({ G, F }) {
  const Q = F.toss, P = F.player, idle = () => () => ({}), spread = (rand) => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(rand() * 2 * Math.PI);
  // (waits a while of no particular length, then does it)
  const whenever = (g, rand, most, ready, act) => { let w = -1; return (dt) => { if (!ready()) { w = -1; return {}; } if (w < 0) w = rand() * most; return (w -= dt) < 0 ? act() : {}; }; };
  const pointAt = (g, to) => { let pushed = false; return () => { if (g.state !== 'point') return {}; const d = to() - g.at; if (!d) return { press: true }; pushed = !pushed; return { stick: pushed ? Math.sign(d) : 0 }; }; };
  return {
    toss: {
      careful: [(g, rand) => G.tossPlayer(g, rand), FAIR.careful, 1500],
      idle: [idle, 0, 3],
      // (throws the moment there is a ring in hand; at any old time; and on seeing the aim over a post, which is too late)
      mashing: [() => () => ({ press: true }), 0, 3],
      random: [(g, rand) => whenever(g, rand, Q.swing, () => g.ready, () => ({ press: true })), FAIR.hasty, 1500],
      startled: [(g, rand) => { let w = null; return (dt) => { if (!g.ready) { w = null; return {}; } if (w === null && g.posts.some((p) => Math.abs(p - g.aim) <= Q.on)) w = P.react + P.shake * spread(rand); return { press: w !== null && (w -= dt) < 0 }; }; }, FAIR.hasty, 1500],
    },
    cups: {
      careful: [(g, rand) => G.cupsPlayer(g, rand), FAIR.careful, 1000],
      idle: [idle, 0, 3],
      mashing: [() => () => ({ press: true }), FAIR.hasty, 1500],
      random: [(g, rand) => { let to = 0, was = null; return pointAt(g, () => { if (was !== g.round) { was = g.round; to = Math.floor(rand() * 3); } return to; }); }, FAIR.hasty, 1500],
      // (sees where it began each time, and looks away)
      dozing: [(g) => { let saw = 0, was = null; const play = pointAt(g, () => saw); return (dt) => { if (was !== g.round) { was = g.round; saw = g.where; } return play(dt); }; }, FAIR.hasty, 1500],
    },
  };
}

// ------------------------------------------------------------------ the rules
async function rules({ expect, F, G, mulberry32 }) {
  const R = await load('festival-rules.js'), { FESTIVAL_SOUNDS } = await load('audio/festival.js'), code = source[join(SRC, 'festival-games.js')].replace(/^\s*(\/\/|\/?\*).*$/gm, '');
  expect(!/\brng\(|Math\.random|from 'three'|\bdocument\b|\bwindow\./.test(code), 'festival-games.js: draws dice, or touches the page');
  expect(!/gold|rocket|\bstate\.(port|wardrobe)/.test(code) && Object.values(R.GAMES).every((g) => g.fee > 0 && typeof g.prize === 'string'), 'festival-games.js: a game pays something');

  // ---- what is heard, and how many of each: only sounds there are, as audio/festival.js takes them
  const rand = mulberry32(7), heard = (g, play) => { const H = []; through(g, play, 60, H); for (const [, c] of H) expect(FESTIVAL_SOUNDS.includes(c.sound), `festival-games.js: there is no sound ${c.sound}`); return H.map(([, c]) => c); };
  const count = (H, s) => H.filter((c) => c.sound === s).length, ns = (H, s) => H.filter((c) => c.sound === s).map((c) => c.n).join();
  let won = null, lost = null;
  for (let i = 0; i < 40 && !won; i++) { const g = new G.RingToss(), H = heard(g, G.tossPlayer(g, rand)); if (g.over.won) won = [g, H]; }
  { const g = new G.RingToss(); lost = [g, heard(g, () => ({ press: true }))]; }
  for (const [g, H] of [won, lost]) expect(count(H, 'ring-throw') === g.rings.length && count(H, 'ring-on') === g.on && count(H, 'ring-miss') === g.rings.length - g.on && count(H, 'fest-win') === (g.over.won ? 1 : 0), 'festival-games.js: a game of ring toss is not heard as it is played');
  expect(ns(won[1], 'ring-on') === '1,2,3' && won[0].over.n === F.toss.need && won[0].rings.every((r) => (r.post >= 0) === F.toss.posts.some((p) => Math.abs(p - r.u) <= F.toss.on)), 'festival-games.js: three on is not a win');
  expect(!lost[0].over.won && lost[0].rings.length === F.toss.rings && lost[0].left === 0, 'festival-games.js: a game of ring toss is lost before its rings are thrown');
  const g = new G.ThreeCups(rand), H = heard(g, (() => { let was = -1; return () => { if (g.state === 'point' && g.at === g.where) return { press: true }; was = -was; return { stick: g.state === 'point' && was > 0 ? Math.sign(g.where - g.at) : 0 }; }; })());
  const all = F.cups.rounds.reduce((n, r) => n + r.swaps, 0), durs = H.filter((c) => c.sound === 'cups-slide').map((c) => c.dur);
  expect(g.over.won && g.over.n === 3 && count(H, 'cups-right') === 3 && !count(H, 'cups-wrong') && count(H, 'fest-win') === 1 && durs.length === all && durs.every((d, i) => !i || d <= durs[i - 1]), 'festival-games.js: three cups, pointed at rightly, is not won and heard as it should be');
  const w = new G.ThreeCups(rand), W = heard(w, () => (w.state === 'point' ? (w.at === w.where ? { stick: w.pushed ? 0 : w.at ? -1 : 1 } : { press: true }) : {}));
  expect(!w.over.won && w.over.n === 0 && count(W, 'cups-wrong') === 1 && !count(W, 'cups-right') && !count(W, 'fest-win') && w.cups[w.shell].up === 1, 'festival-games.js: a wrong cup is not the end of it, with the shell shown');

  // ---- each faster than the last, and every shuffle there is: no change put straight back, the shell moved, and as likely in one place as another
  expect(F.cups.rounds.length === 3 && F.cups.rounds.every((r, i, L) => !i || r.dur < L[i - 1].dur), 'config.js: the cups don\'t get quicker');
  for (const { swaps } of F.cups.rounds) for (const start of [0, 1, 2]) {
    const ends = [0, 0, 0];
    for (let c = 0, n = 3 * 2 ** (swaps - 1); c < n; c++) {
      // (the dice that give the c-th of them)
      const S = G.shuffle(swaps, (() => { let k = c, first = true; return () => { const of = first ? 3 : 2, v = k % of; k = Math.floor(k / of); first = false; return (v + 0.5) / of; }; })());
      let at = start, rest = 0;
      for (const [i, [a, b]] of S.entries()) { if (i && S[i - 1][0] === a && S[i - 1][1] === b) expect(false, 'festival-games.js: two cups change over and straight back'); if (at === a) { at = b; rest = 0; } else if (at === b) { at = a; rest = 0; } else expect(++rest < 2, 'festival-games.js: the shell\'s cup sits out two changes running'); }
      ends[at]++;
    }
    expect(ends[0] === ends[1] && ends[1] === ends[2], `config.js: after ${swaps} changes the shell is more often in one place than another (${ends.join(', ')}): an odd number of them`);
  }

  // ---- the cups as they are drawn: never through each other, never jumping, the shell only ever shown under its own
  const P = new G.ThreeCups(mulberry32(3)), play = G.cupsPlayer(P, mulberry32(4)), slow = Math.min(...F.cups.rounds.map((r) => r.dur));
  let last = JSON.parse(JSON.stringify(P.cups));
  while (!P.over) {
    P.update(1 / 240, play(1 / 240));
    for (const [i, c] of P.cups.entries()) {
      expect(Math.hypot(c.x - last[i].x, c.z - last[i].z) < (2 * 2.2) / slow / 240 + 1e-6, 'festival-games.js: a cup jumps');
      for (const d of P.cups.slice(i + 1)) expect(Math.hypot(c.x - d.x, c.z - d.z) > 0.6, 'festival-games.js: two cups go through each other');
      expect(!(c.up && P.state === 'shuffle') && c.up >= 0 && c.up <= 1, 'festival-games.js: a cup is lifted while they go round');
    }
    last = JSON.parse(JSON.stringify(P.cups));
  }

  // ---- what ends a game nobody plays: the stall's patience; and the dash's candle, its lanterns in any order
  for (const [n, q] of [[new G.RingToss(), F.toss], [new G.ThreeCups(rand), F.cups]]) { const o = through(n, () => ({}), 60); expect(!o.won && o.n === 0 && o.time < q.patience + 10, 'festival-games.js: a game nobody plays goes on'); expect(n.update(1, { press: true }).length === 0 && n.over === o, 'festival-games.js: a game that is over goes on'); }
  const line = { from: { x: 0, y: 0, z: 0 }, lanterns: [1, 2, 3].map((i) => ({ x: i * 9, y: 0, z: 0 })) }, D = new G.LanternDash(line, 10), at = (x, y = 0) => ({ x, y, z: 0 });
  expect(D.state === 'ready' && !D.update(0.1, at(9)).length && D.n === 0 && D.burn === 1, 'festival-games.js: a lantern is touched before the off');
  D.update(F.ready, at(0)); expect(D.state === 'run' && D.next === 0 && D.update(0.1, at(18))[0]?.n === 1 && D.next === 0 && D.update(0.1, at(18)).length === 0, 'festival-games.js: a lantern counts in its turn only, or twice');
  D.update(0.1, at(9, 3)); expect(D.n === 1, 'festival-games.js: a lantern is touched from the floor over it');
  D.update(0.1, at(9)); expect(D.next === 2 && D.update(0.1, at(27)).some((c) => c.sound === 'fest-win') && D.over.won && D.over.n === 3 && D.over.time < 1, 'festival-games.js: all its lanterns touched, the dash is not won');
  const B = new G.LanternDash(line, 10); for (let i = 0; i < 120; i++) B.update(0.1, at(9)); expect(!B.over.won && B.over.n === 1 && B.over.time === 10 && B.burn === 0, 'festival-games.js: the candle burns on');
}

/** The same game at any frame rate: the same presses at the same moments (mid-frame at every one of them), heard within a frame of each other. */
function steady({ expect, F, G, mulberry32 }) {
  const script = (times) => { let t = 0, i = 0; return (dt) => { t += dt; const e = i < times.length && times[i][0] < t - 1e-9 ? times[i++][1] : {}; return e; }; };
  const toss = [0.9, 2.9, 4.1, 6.3, 9.5].map((t) => [t, { press: true }]), push = (t, s) => [[t, { stick: s }], [t + 0.2, {}]], cups = [...push(4.5, -1), [5, { press: true }], ...push(10.5, 1), [11, { press: true }], ...push(17, 1), [17.5, { press: true }]];
  for (const [what, make, times] of [['ring toss', () => new G.RingToss(), toss], ...[1, 2, 3, 4, 5, 6].map((s) => ['three cups', () => new G.ThreeCups(mulberry32(s)), cups])]) {
    const runs = [...RATES, 1000].map((fps) => { const g = make(), H = []; return { fps, over: through(g, script(times), fps, H), H }; }), A = runs[3];
    for (const B of runs.slice(0, 3)) expect(B.over.won === A.over.won && B.over.n === A.over.n && B.H.length === A.H.length && B.H.every(([t, c], i) => c.sound === A.H[i][1].sound && Math.abs(t - A.H[i][0]) <= 2 / B.fps + 0.002) && Math.abs(B.over.time - A.over.time) <= 2 / B.fps + 0.002, `festival-games.js: ${what} is another game at ${B.fps} frames a second`);
  }
}

// ------------------------------------------------------------------ the dash, in a town
async function dash({ name, label, I, stage }, { expect, C, G, F, mulberry32 }, errors) {
  const L0 = await load('festival-lay.js'), P = await load('town-people.js'), { walkMap, walks } = await load('ashore/town-walk.js'), { CharacterController } = await load('ashore/controller.js');
  const { L, kit } = await laid(I, stage), X = L0.layFestival(L, name, kit.near.cords), bad = (m) => errors.push(`${label}: ${m}`);
  if (!X.dash) { bad('has no dash'); return {}; }
  const W = { ...L0.walkFestival(L, X), movers: P.bodiesOf(P.placePeople(L, name).people) }, M = walkMap(W), D = X.dash;
  // (the way to a lantern from anywhere: every walk is worked out from the lantern, once, and followed back)
  const home = D.lanterns.map((p) => { const n = M.node(p.x, p.z, p.y); return n < 0 ? null : walks(M, n); });
  if (home.some((h) => !h)) { bad('a lantern of the dash can\'t be stood at'); return {}; }
  const way = (p, q) => { const n = M.node(p.x, p.z, p.y); return n < 0 ? null : home[D.lanterns.indexOf(q)].path(n)?.reverse(); };
  const candle = G.candleIn(name, stage), long = 200, at = D.from, yaw = X.stalls.find((S) => S.game === 'dash').stand.yaw;
  const go = (fps, play, c = candle) => {
    const ctl = new CharacterController(W, C.ASHORE), g = new G.LanternDash(D, c), dt = 1 / fps, move = play(g, ctl);
    ctl.teleport(at.x, at.y + 0.05, at.z, yaw);
    while (!g.over) { const ev = ctl.update(dt, move(dt)); if (ev.splashed) { bad('a runner at the dash falls in the water'); break; } g.update(dt, ctl.pos); }
    return g.over || { won: false, n: 0, time: Infinity };
  };
  // ---- with care, at any frame rate; and the candle that makes of it
  const runs = RATES.map((fps) => go(fps, (g, ctl) => G.dashPlayer(g, ctl, way), long)), careful = Math.max(...runs.map((r) => r.time)), should = Math.round(careful * F.dash.spare);
  if (!runs.every((r) => r.won)) { bad(`the careful runner touches ${Math.min(...runs.map((r) => r.n))} lanterns of the dash`); return {}; }
  expect(careful - Math.min(...runs.map((r) => r.time)) < 0.6, `${label}: the dash takes ${runs.map((r) => r.time.toFixed(1)).join(', ')} s at ${RATES.join(', ')} frames a second`);
  const spare = 1 - careful / candle, [least, most] = FAIR.spare;
  if (!(spare >= least && spare <= most)) { bad(`its candle burns ${candle} s, and a careful runner takes ${careful.toFixed(1)}: put ${should} in FESTIVAL.dash.candle (config.js)`); return {}; }
  // ---- and lost: standing still; at a walk; the lanterns in no particular order, looking about for each as anybody does (`finish` counts those); and headlong at whichever is nearest, houses or no houses
  for (const fps of RATES) { const o = go(fps, () => () => ({})); expect(!o.won && o.n === 0, `${label}: the dash is won standing still`); }
  const walk = go(60, (g, ctl) => G.dashPlayer(g, ctl, way, { run: false })), rand = mulberry32(28), any = [];
  expect(!walk.won, `${label}: the dash is won at a walk`);
  for (let k = 0; k < 12; k++) { const order = D.lanterns.map((_, i) => [rand(), i]).sort((a, b) => a[0] - b[0]).map((q) => q[1]); any.push(go(60, (g, ctl) => G.dashPlayer(g, ctl, way, { order })).won ? 1 : 0); }
  const headlong = go(60, (g, ctl) => () => { const p = ctl.pos, [d, q] = D.lanterns.reduce((m, l, i) => { const e = g.lit[i] ? Infinity : Math.hypot(l.x - p.x, l.z - p.z); return e < m[0] ? [e, l] : m; }, [Infinity, null]); return g.state === 'run' && q ? { wishX: (q.x - p.x) / d, wishZ: (q.z - p.z) / d, run: true } : {}; });
  expect(!headlong.won, `${label}: the dash is won running straight at each lantern`);
  // ---- but not only in the order it is laid in, which nobody tells you: the nearest next, as the crow flies, is quick enough as well
  const order = []; for (let q = at; order.length < D.lanterns.length;) { const i = D.lanterns.reduce((m, l, k) => (order.includes(k) || (m >= 0 && Math.hypot(l.x - q.x, l.z - q.z) >= Math.hypot(D.lanterns[m].x - q.x, D.lanterns[m].z - q.z)) ? m : k), -1); order.push(i); q = D.lanterns[i]; }
  const nearest = go(60, (g, ctl) => G.dashPlayer(g, ctl, way, { order }));
  expect(nearest.won, `${label}: the dash is lost going for the nearest lantern next: ${nearest.n} of them in ${candle} s`);
  return { candle, careful, spare, any, nearest: nearest.time };
}
