// The gallery's look at the avalanche (Phase 19): the ice gully
// (ashore/gully.js) with its run drawn as the game draws it (run-art.js, the
// ice kit, avalanche-art.js) and played by the game's own rules (run.js) and
// test runner up to one moment, then held there. `show=avalanche&at=…&view=spot`:
//   the snow     far | near | close   the front as the rules keep it (about 1.5 s behind), 0.9 s and 0.45 s
//                                     behind, seen from down the trough
//                behind               0.45 s behind, as the game's camera sees it: what blows past you
//                fall                 coming down the fall after you, on the plunge
//                settle               just stopped between the horns: the cloud of powder rolling out
//   in the way   drift | column | arch | icicles | serac | fork | crevasse | stream | horns
//                                     each as you come to it, with somebody beside it for size;
//                                     `after=1`: once the snow has gone over (the horns: its heap)
//   the poses    luge | seated | flat | pop | tumble | mitten
// `level=frostspire` plays Frostspire's own run instead (its trough, the horns at its foot), with two places more:
//   the cornice  cornice | break     on the rim while the run waits, with somebody on the tongue; and letting go
//                                     as you go off the top
// The explorer wears what the outfit subject takes (`top=parka&hat=furHood`, profileFrom).
import { Explorer } from '../explorer.js';
import { runLean } from '../explorer-run.js';
import { ASHORE } from '../config.js';
import { initProps } from '../props.js';
import { mulberry32 } from '../util.js';
import { buildGullyLevel } from '../ashore/gully.js';
import { buildFrostspireLevel } from '../ashore/frostspire.js';
import { BoulderRun, runAt } from '../ashore/run.js';
import { runPilot } from '../ashore/run-check.js';
import { buildRun } from '../ashore/run-art.js';

const STEP = 1 / 60;
const SNOW = { far: null, near: 0.9, close: 0.45, behind: 0.45 };   // the front's lead (s); null: as the rules have it
const THINGS = { drift: ['log', 'drift'], column: ['log', 'column'], arch: ['bar', 'arch'], icicles: ['bar', 'icicles'], serac: ['rock', 'serac'], fork: ['rock', 'pillar'], crevasse: ['gap', 'crack'], stream: ['gap', 'stream'], horns: ['rock', null] };
const POSES = ['luge', 'seated', 'flat', 'pop', 'tumble', 'mitten'];
const CORNICE = ['cornice', 'break'];
export const AVALANCHE_PLACES = [...Object.keys(SNOW), 'fall', 'settle', ...Object.keys(THINGS), ...POSES, ...CORNICE];
export const AVALANCHE_LEVELS = ['gully', 'frostspire'];

/** Run `fn` with dice that always fall the same way, so the same URL draws the same picture. */
function seeded(seed, fn) {
  const real = Math.random;
  Math.random = mulberry32(seed);
  try { return fn(); } finally { Math.random = real; }
}

export function avalancheView(q, stage, profileFrom) {
  initProps();
  const warnings = [];
  const where = q.level || 'gully', frost = where === 'frostspire';
  if (!AVALANCHE_LEVELS.includes(where)) warnings.push(`level=${where} is not one of ${AVALANCHE_LEVELS.join(', ')}`);
  let at = q.at || 'near';
  if (!AVALANCHE_PLACES.includes(at)) { warnings.push(`at=${at} is not one of ${AVALANCHE_PLACES.join(', ')}`); at = 'near'; }
  const after = q.after === '1' && !!THINGS[at];
  if (q.after === '1' && !THINGS[at]) warnings.push(`after=1 goes with something in the way (${Object.keys(THINGS).join(', ')})`);
  if (CORNICE.includes(at) && !frost) { warnings.push(`at=${at} is Frostspire's: add level=frostspire`); at = 'near'; }
  const level = frost ? buildFrostspireLevel({ name: 'Frostspire' }, { quality: 'high' }) : buildGullyLevel({ kind: 'ice', name: 'The ice gully' });
  level.syncStory?.({ journal: false });
  level.snowIn?.(0, 'open');   // (as it lies once you are on the summit)
  stage.add(level.group);
  const run = new BoulderRun(level, ASHORE), R = run.R, V = run.Q.speed, art = buildRun(run, [], { ground: R.ground || level.groundAt });
  level.group.add(art.group);
  const ex = new Explorer(profileFrom(q, warnings));
  ex.setPose('ground');
  level.group.add(ex.root);

  // a stand-in for the controller: the rules put it where the run has you
  const sp = level.spawn;
  const ctl = { pos: { x: sp.x, y: sp.y, z: sp.z }, prev: {}, vel: { x: 0, y: 0, z: 0 }, yaw: sp.yaw, prevYaw: sp.yaw, grounded: true, run: null, ride: null, snapDown() {}, teleport() {} };
  let clock = 0, lean = 0;
  const pose = (dt) => {
    ex.root.position.set(ctl.pos.x, ctl.pos.y, ctl.pos.z);
    ex.root.rotation.y = ctl.yaw;
    ex.update(dt, clock, { footSpeed: 0, grounded: ctl.grounded, vy: ctl.run ? ctl.vel.y : 0, turn: 0, windRel: Math.PI, windStrength: 0.4, run: ctl.run });
    const [want, rate] = runLean(ctl.run);
    lean = want + (lean - want) * Math.exp(-rate * dt);
    const back = Math.abs(lean) > 1e-3;
    ex.root.rotation.order = back ? 'YXZ' : 'XYZ';
    if (back) { ex.root.rotation.x = lean; ex.root.rotation.z = 0; }
  };
  /** Play on until `until()`, by `input` (a test runner, or nothing at all), the front held `lead` s behind if it says. */
  const play = (until, input, lead = null, most = 60) => {
    for (let i = 0; i < most * 60; i++) {
      clock += STEP;
      run.update(STEP, ctl, input(STEP));
      if (lead != null && run.state === 'run') { run.sb = run.s - lead * V; run.place(ctl); }
      pose(STEP);
      art.update(STEP, clock, ctl);
      level.update?.(STEP, clock, { pos: ctl.pos, chase: run.state });
      if (until()) return true;
    }
    return false;
  };
  const clean = () => runPilot(run), none = () => ({}), since = () => (run.s - R.plunge.to) / V;
  const thing = THINGS[at] ? run.list.find((k) => k.kind === THINGS[at][0] && (THINGS[at][1] ? k.o.look === THINGS[at][1] : k.gate)) : null;
  if (THINGS[at] && !thing) warnings.push(`this run has no ${at}`);
  const found = seeded(19, () => {
    if (at === 'cornice') {
      // nobody has set off: somebody stands on the tongue, looking down over the rim
      const M = R.mouth, b = R.back || level.spawn, yaw = Math.atan2(M.x - b.x, M.z - b.z);
      ctl.pos.x = M.x - Math.sin(yaw) * 0.7; ctl.pos.y = M.y; ctl.pos.z = M.z - Math.cos(yaw) * 0.7; ctl.yaw = yaw;
      pose(STEP); art.update(STEP, 0, ctl); level.update?.(STEP, 0, { pos: ctl.pos, chase: 'idle' });
      return true;
    }
    if (thing && !after) {
      // nobody has set off: somebody stands beside it, for size
      const a = runAt(R, thing.s0 - (thing.kind === 'gap' ? 0.7 : 1.3), thing.gate ? 0 : Math.max(-R.half + 0.7, thing.u0 - 0.9));
      ctl.pos.x = a.x; ctl.pos.y = a.y; ctl.pos.z = a.z; ctl.yaw = a.yaw + 0.5;
      pose(STEP); art.update(STEP, 0, ctl);
      return true;
    }
    run.begin(ctl);
    if (at === 'break') return play(() => run.state === 'plunge' && run.t > 0.45, clean());
    if (thing) {
      // the whole run, and a moment more for the powder to settle
      let n = 0;
      return play(() => run.state === 'done', clean()) && play(() => ++n > 150, none);
    }
    if (at === 'fall' || at === 'luge') return play(() => run.state === 'plunge' && run.s > (run.from + R.plunge.to) * 0.5 + 3, clean());
    if (at in SNOW) return play(() => run.state === 'run' && since() > 1.9, clean(), SNOW[at]);
    if (at === 'settle') return play(() => run.jam >= 0.3, clean());
    if (at === 'seated') return play(() => run.state === 'run' && since() > 1.9, clean());
    if (at === 'flat') return play(() => run.duckT > 0.3, clean());
    if (at === 'pop') return play(() => run.air && run.vh < 1 && run.state === 'run', clean());
    if (at === 'tumble') return play(() => run.stumble > 0 && run.stumble < run.Q.stumble * 0.62, runPilot(run, { miss: (row, i) => i === 0 }));
    return play(() => run.state === 'caught' && run.t > 0.95, none);   // the mitten
  });
  if (!found) warnings.push(`the run never came to "${at}"`);

  // where from: `yaw` is where the camera stands, as a heading from the spot
  const me = ctl.pos, way = runAt(R, Math.min(R.path.length, Math.max(0, run.state === 'idle' && thing ? thing.s0 : run.s))).yaw;
  const P = (x, y, z, span, yaw, pitch) => ({ x, y, z, span, yaw, pitch });
  let spot;
  if (at === 'cornice' || at === 'break') {
    const M = R.mouth, side = Math.atan2(M.x, M.z);
    spot = at === 'cornice' ? P(M.x, M.y + 0.2, M.z, 9, side + 2.3, 0.25) : P(M.x, M.y - 1.5, M.z, 13, side + 1.6, 0.05);
  } else if (thing) {
    const fork = at === 'fork', gate = !!thing.gate, m = runAt(R, fork ? thing.s0 + 4 : (thing.s0 + thing.s1) / 2, gate ? 0 : (thing.u0 + thing.u1) / 2);
    spot = gate ? P(m.x, m.y + 2.6, m.z, 15, m.yaw - 0.25, 0.14) : P(m.x, m.y + (fork ? 1.6 : 1.1), m.z, fork ? 17 : thing.kind === 'gap' ? 10 : 9, m.yaw + Math.PI + 0.42, fork ? 0.5 : 0.34);
  } else if (at === 'behind') spot = P(me.x, me.y + 1.2, me.z, 12, way + Math.PI, 1.1);
  else if (at in SNOW) {
    const b = run.boulder();
    spot = P((me.x + b.x) / 2, (me.y + b.y) / 2 + 0.9, (me.z + b.z) / 2, 13 + (SNOW[at] == null ? 9 : SNOW[at] * 5), way + 0.3, 0.26);
  } else if (at === 'fall') { const b = run.boulder(); spot = P((me.x + b.x) / 2, (me.y + b.y) / 2, (me.z + b.z) / 2, 22, way + 1.15, 0.12); }
  else if (at === 'settle') { const m = runAt(R, R.gate + 3); spot = P(m.x, m.y + 2.4, m.z, 18, m.yaw - 0.3, 0.16); }
  else if (at === 'mitten') spot = P(me.x, me.y + 0.8, me.z, 5, way + Math.PI - 0.7, 0.42);   // (from up the trough: the front lies slumped just past you)
  else if (at === 'luge' && frost) spot = P(me.x, me.y + 0.7, me.z, 4.5, way + Math.PI - 0.55, 0.4);   // (Frostspire's fall is walled in ice: from behind, above)
  else spot = P(me.x, me.y + (at === 'luge' ? 0.9 : 0.55), me.z, 3.3, way + (at === 'luge' ? 1.5 : 0.95), 0.24);
  return {
    group: level.group, ground: 'sea', warnings, spot, note: `the avalanche${frost ? ' on Frostspire' : ''}: ${at}${after ? ', after' : ''}`,
    update(dt, t, env = {}) {
      // held: the billows breathe and the mitten waves, and nothing moves on (but the level's night and its fall's
      // ice, clear between the eye and you as in the game; the cornice is held where it was letting go)
      clock = t;
      pose(0);
      art.update(0, t, ctl);
      if (at !== 'break') level.update?.(dt, t, { pos: ctl.pos, eye: env.eye, night: env.night || 0, chase: run.state });
    },
    dispose() { art.dispose(); ex.dispose?.(); level.dispose(); },
  };
}
