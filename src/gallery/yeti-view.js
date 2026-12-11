// The gallery's look at the Yeti (Phase 20.3): his island's plateau as the game
// builds it (ashore/yeti.js), with him (yeti-art.js), the ropes (yeti-ropes.js)
// and what he throws (yeti-snow.js) drawn as the game draws them. What he throws
// is played by the game's own fight (yeti-rules.js) up to one moment and held
// there. `show=yeti&at=…&view=spot`:
//   him        sit | scoop | throw | roll | roar | stand | wave | lope   held in that pose, you beside him for size
//              freed                                                     on his feet, the net in a heap behind him
//   the ropes  ropes (the plateau from above, every rope taut) | knot (one being worked loose) |
//              whip (one whipping back) | slack (five untied, one to go)
//   the snow   ball (one in the air and its ring) | fan (three) | splash | splat (what it leaves lying) |
//              forming (the great snowball being patted together) | roller | burst (the roller on a rock) |
//              screen (snow on the screen after a hit)
//   you        kneel | hit | dazed | bonk
//   overview   the whole island
import { Explorer } from '../explorer.js';
import { DEFAULT_PROFILE } from '../cosmetics.js';
import { initProps } from '../props.js';
import { buildYetiLevel } from '../ashore/yeti.js';
import { YETI_POSES } from '../ashore/yeti-art.js';

const STEP = 1 / 60;
const HIM = { sit: 0, scoop: 0.7, throw: 0.55, roll: 0.6, roar: 0.5, stand: 0, wave: 0, lope: 0.3 };
const ROPES = ['ropes', 'knot', 'whip', 'slack'], SNOW = ['ball', 'fan', 'splash', 'splat', 'forming', 'roller', 'burst', 'screen'], YOU = ['kneel', 'hit', 'dazed', 'bonk'];
export const YETI_PLACES = [...YETI_POSES, 'freed', ...ROPES, ...SNOW, ...YOU, 'overview'];

export function yetiView(q, stage) {
  initProps();
  const warnings = [];
  let at = q.at || 'sit';
  if (!YETI_PLACES.includes(at)) { warnings.push(`at=${at} is not one of ${YETI_PLACES.join(', ')}`); at = 'sit'; }
  const level = buildYetiLevel({ name: "Whaler's Fell", seed: 0 });
  stage.add(level.group);
  const T = level.yeti, F = level.fight.F, c = T.c, art = level.art;
  const ex = new Explorer(DEFAULT_PROFILE);
  ex.setPose('ground');
  level.group.add(ex.root);

  // a stand-in for the controller, where the fight sees you
  const ctl = { pos: { x: c.x, y: c.y, z: c.z }, vel: { x: 0, y: 0, z: 0 }, yaw: 0, grounded: true, reel: 0, speed: 0, knock() {}, teleport() {} };
  /** Stand at `r` m out from his middle, `a` round from the path, facing him (or `yaw`). */
  const stand = (r, a, yaw) => {
    const s = Math.sin(T.turn + a), co = Math.cos(T.turn + a);
    ctl.pos.x = c.x + s * r; ctl.pos.z = c.z + co * r; ctl.pos.y = level.groundAt(ctl.pos.x, ctl.pos.z);
    ctl.yaw = yaw ?? Math.atan2(c.x - ctl.pos.x, c.z - ctl.pos.z);
  };
  const you = { kneel: null, splat: null, dazed: null, bonk: null };
  let clock = 0;
  const pose = (dt) => {
    ex.root.position.set(ctl.pos.x, ctl.pos.y, ctl.pos.z);
    ex.root.rotation.y = ctl.yaw;
    const busy = Object.values(you).some((v) => v != null);
    ex.update(dt, clock, { footSpeed: 0, grounded: true, vy: 0, turn: 0, windRel: Math.PI, windStrength: 0.4, yeti: busy ? you : null });
  };
  /** Play the fight on until `until()` (`safe`: he never hits you). */
  const play = (until, { safe = true, most = 30 } = {}) => {
    for (let i = 0; i < most * 60; i++) {
      clock += STEP;
      if (safe) F.lastHit = F.time;
      F.update(STEP, ctl, {});
      level.update(STEP, clock, { pos: ctl.pos });
      pose(STEP);
      if (until()) return true;
    }
    return false;
  };
  const settle = (s = 1) => { for (let i = 0; i < s * 60; i++) { clock += STEP; level.update(STEP, clock, { pos: ctl.pos }); pose(STEP); } };
  const angry = (knots = 0) => level.fight.set({ knots, angry: true });

  let found = true;
  if (at in HIM || at === 'freed') {
    // him held in a pose, you a few metres off for size
    // (him turned between you and the camera)
    art.face(c.x + Math.sin(T.turn - 1.3) * 5, c.z + Math.cos(T.turn - 1.3) * 5);
    stand(4.2, -1.45);
    if (at === 'freed' || at === 'stand' || at === 'wave' || at === 'lope') level.fight.set({ freed: true });
    art.act = { pose: at === 'freed' ? 'stand' : at, k: HIM[at] ?? 0, mood: at === 'sit' ? -0.8 : 0, ball: at === 'throw' || at === 'scoop', net: at === 'freed' || at === 'stand' || at === 'wave' || at === 'lope' ? 1 : 0, snap: true };
    settle(0.2);
    art.act.snap = false;
  } else if (at === 'ropes' || at === 'overview') {
    stand(14, 0);
    settle(0.3);
  } else if (at === 'knot' || at === 'kneel') {
    const K = T.knots[1], sp = K.spots[0];
    ctl.pos.x = sp.x; ctl.pos.z = sp.z; ctl.pos.y = level.groundAt(sp.x, sp.z); ctl.yaw = Math.atan2(K.x - sp.x, K.z - sp.z);
    F.knots[1].done = F.Y.untie * 0.55;
    you.kneel = 0.55;
    art.face(ctl.pos.x, ctl.pos.z);
    settle(0.6);
  } else if (at === 'whip') {
    stand(9, 0.3);
    art.face(ctl.pos.x, ctl.pos.z);
    settle(0.2);
    F.knots[0].untied = true; F.ropes();
    settle(0.3);
  } else if (at === 'slack') {
    stand(12, 0.3);
    level.fight.set({ knots: 5, angry: true });
    settle(0.3);
  } else if (at === 'screen' || at === 'hit') {
    stand(8, 0.9);
    angry();
    found = play(() => F.balls.length > 0 && F.balls[0].t < 0.5);
    you.splat = at === 'hit' ? 0.22 : 0.3;
    settle(0.05);
    if (at === 'screen') art.snow.holdScreen(0.3);
  } else if (at === 'dazed') {
    stand(9, 0.9);
    level.fight.set({});
    F.state = 'out'; F.outT = F.Y.out - 1.2;
    you.dazed = 1.2; you.splat = 1.2;
    settle(0.4);
  } else if (at === 'bonk') {
    stand(3.3, 0.3);
    level.fight.set({ freed: true });
    art.act = { pose: 'stand', k: 0, mood: 1, net: 1, snap: true };
    art.face(ctl.pos.x, ctl.pos.z);
    settle(0.1);
    art.act.snap = false;
    you.bonk = 0.4;
    settle(0.02);
  } else if (at === 'ball' || at === 'splash' || at === 'splat') {
    stand(8, 0.3);
    angry();
    if (at === 'ball') found = play(() => F.balls.length > 0 && F.balls[0].t < F.balls[0].T * 0.45);
    else {
      let n = -1;
      found = play(() => { if (n < 0 && F.ev.splashes.length) n = 0; else if (n >= 0) n++; return n >= (at === 'splash' ? 6 : 75); });
    }
    // you've stepped aside: it was never going to hit
    stand(10.5, -0.2);
  } else if (at === 'fan') {
    stand(8, 0.3);
    angry(4);
    found = play(() => F.balls.length >= 3 && F.balls[0].t < F.balls[0].T * 0.5);
  } else if (at === 'forming' || at === 'roller' || at === 'burst') {
    stand(12.5, 1.6);
    angry(4);
    if (at === 'forming') found = play(() => F.wind?.kind === 'roller' && F.wind.t < F.wind.T * 0.3);
    else if (at === 'roller') found = play(() => F.rollers.length > 0 && Math.hypot(F.rollers[0].x - c.x, F.rollers[0].z - c.z) > 4.5);
    else {
      let n = -1, had = false;
      found = play(() => { if (F.rollers.length) had = true; else if (had && n < 0) n = 0; if (n >= 0) n++; return n >= 7; });
    }
  }
  if (!found) warnings.push(`the fight never came to "${at}"`);
  // held: nothing from the last frame happens again
  F.ev.splashes.length = 0; F.ev.hit = null; F.ev.threw = null; F.ev.rolled = null;

  // where from: `yaw` is where the camera stands, as a heading from the spot
  const P = (x, y, z, span, yaw, pitch) => ({ x, y, z, span, yaw, pitch });
  const me = ctl.pos, toMe = Math.atan2(me.x - c.x, me.z - c.z), ball = F.balls[0], roll = F.rollers[0];
  let spot;
  if (at in HIM || at === 'freed') {
    // from his front, his right for a throw or a scoop, and side-on for the lope (he faces T.turn − 1.3)
    const from = T.turn - 1.3 + (at === 'throw' || at === 'scoop' ? -0.9 : at === 'lope' ? 1.4 : 0.8);
    spot = P(c.x, c.y + (at === 'sit' || at === 'scoop' || at === 'roll' || at === 'roar' || at === 'throw' ? 1.6 : 2), c.z, at === 'freed' ? 8 : 6.5, from, 0.12);
  }
  else if (at === 'ropes') spot = P(c.x, c.y, c.z, 30, T.turn + 0.4, 1.0);
  else if (at === 'overview') spot = P(c.x, c.y - 10, c.z + 25, 120, T.turn + 0.7, 0.55);
  else if (at === 'slack') spot = P(c.x, c.y + 0.5, c.z, 16, toMe - 0.5, 0.6);
  else if (at === 'whip') { const K = T.knots[0]; spot = P((K.x + c.x) / 2, c.y + 1.2, (K.z + c.z) / 2, 12, T.turn + T.knots[0].a + 1.6, 0.3); }
  else if (at === 'knot') { const K = T.knots[1]; spot = P(K.x, K.y + 0.2, K.z, 1.8, ctl.yaw + 1.3, 0.3); }
  else if (at === 'bonk') spot = P(me.x, me.y + 1.1, me.z, 4.2, ctl.yaw + 0.95, 0.15);
  else if (YOU.includes(at)) spot = P(me.x, me.y + (at === 'dazed' ? 0.85 : at === 'kneel' ? 0.6 : 0.9), me.z, at === 'kneel' ? 3 : 3.1, ctl.yaw + (at === 'kneel' ? 1.3 : 0.5), 0.2);
  else if (at === 'screen') spot = P(me.x, me.y + 1.4, me.z, 5, toMe, 0.3);
  else if (at === 'ball' && ball) spot = P((ball.x + c.x) / 2, c.y + 3, (ball.z + c.z) / 2, 13, Math.atan2(ball.x - c.x, ball.z - c.z) + 1.4, 0.25);
  else if (at === 'fan' && ball) spot = P(ball.x, c.y + 2, ball.z, 12, toMe + 0.9, 0.45);
  else if ((at === 'splash' || at === 'splat') && F.log.length) { const L = F.log[F.log.length - 1]; spot = P(L.x, c.y + 0.4, L.z, 4.5, toMe + 0.8, 0.35); }
  else if (at === 'roller' && roll) spot = P(roll.x, c.y + 0.8, roll.z, 8, Math.atan2(roll.dx, roll.dz) + 1.3, 0.25);
  else if (at === 'burst' || at === 'forming') spot = P((me.x + c.x) / 2, c.y + 1.2, (me.z + c.z) / 2, 13, toMe + 1.2, 0.3);
  else spot = P(c.x, c.y + 1.5, c.z, 14, toMe + 0.5, 0.25);
  return {
    group: level.group, ground: 'sea', warnings, spot, note: `the Yeti: ${at}`,
    update(dt, t) {
      // held: the fur and the ropes breathe, and nothing moves on
      clock = t;
      pose(0);
      level.update(0, t, { pos: ctl.pos });
    },
    dispose() { ex.dispose?.(); level.dispose(); },
  };
}
