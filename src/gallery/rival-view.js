// The gallery's look at the two set pieces of the rival captain's story that
// only exist while they are being played: the kraken (kraken.js) and Sable on
// foot in a land race (ashore/pacer.js). Both are the game's own classes, run
// here with a stand-in for the game (no sound, no HUD, no save) up to one
// moment and then held there.
//
// `show=kraken`: the Redwing held in the trench, the coil over her foredeck,
// the creature's bulk and eyes under her, and tentacles at `moment`:
//   warn    the shadow and the boil of bubbles before one comes up
//   risen   standing out of the water, about to come down
//   slam    on its way down
//   lie     just landed: the splash ring and the spray
//   sink    going under again
//   group   five at once, one at each of those moments
// `at=coil|eyes|arm` with `view=spot` is close on the coil, the eyes or the
// one tentacle.
//
// `show=pacer`: Sable on a generated island (`biome`, `seed`, `dist`, `r` as
// `show=level` takes them) at `moment`:
//   wait    on the beach beside the landing spot, turned to you
//   ready   the countdown: turned to the way the route sets off
//   run     on the ground, at Sable's pace
//   crouch  the pause before a jump
//   hop     mid-air over the first gap
//   search  the relic scramble: looking for the first relic
//   top     at the summit, turned back to you
// Look at it with `view=spot`; `side=front|quarter|side|back|wide` is where
// from, round Sable (`wide` has whoever they are racing in it, on the beach).
// `phase=<0-1>` holds the stride.
import * as THREE from 'three';
import { Boat } from '../boat.js';
import { Explorer } from '../explorer.js';
import { DEFAULT_PROFILE } from '../cosmetics.js';
import { SABLE_PROFILE, SABLE_LIVERY } from '../rival-text.js';
import { UPGRADES, upgradeValue } from '../config.js';
import { initProps } from '../props.js';
import { Kraken } from '../kraken.js';
import { LandRace, PACE } from '../ashore/pacer.js';
import { generateLevel } from '../ashore/levelgen.js';
import { shoalOf } from '../ashore/shapes.js';
import { mulberry32, wrapAngle } from '../util.js';

const STEP = 1 / 60;
const num = (v, d) => (Number.isFinite(parseFloat(v)) ? parseFloat(v) : d);

/** Run `fn` with dice that always fall the same way, so the same URL draws the same picture. */
function seeded(seed, fn) {
  const real = Math.random;
  Math.random = mulberry32(seed);
  try { return fn(); } finally { Math.random = real; }
}

// What the two classes ask of the game besides a scene: nothing that shows.
const QUIET = {
  audio: { play: () => {} },
  ui: { fade: async () => {}, toast: () => {}, setRace: () => {}, countdown: () => {} },
};

// ------------------------------------------------------------------ kraken
// A tentacle is taken from its warning to `state`, and `into` seconds on.
const TENTACLE = { warn: ['tele', 1.5], risen: ['rise', 0.8], slam: ['slam', 0.26], lie: ['lie', 0.12], sink: ['sink', 0.45] };
export const KRAKEN_MOMENTS = [...Object.keys(TENTACLE), 'group'];
export const KRAKEN_PLACES = ['coil', 'eyes', 'arm'];
// Where things are, as seen from the `quarter` view: `u` metres to its right
// of the Redwing, `v` metres towards it; `turn` swings the strip a slam lies
// along away from straight across the picture.
const TOWARDS = [Math.sin(0.7), Math.cos(0.7)], ACROSS = [Math.cos(0.7), -Math.sin(0.7)];
const seen = (u, v) => ({ x: ACROSS[0] * u + TOWARDS[0] * v, z: ACROSS[1] * u + TOWARDS[1] * v });
const ONE = { u: -24, v: 6, turn: 0 };
const FIVE = [
  { moment: 'lie', u: 12, v: 28, turn: 0.3 },
  { moment: 'risen', u: -26, v: 4, turn: 0 },
  { moment: 'slam', u: 28, v: -10, turn: 2.6 },
  { moment: 'sink', u: -32, v: -26, turn: -0.4 },
  { moment: 'warn', u: 4, v: -30, turn: 0.2 },
];
const REDWING_RIG = { sail: 2, hull: 1, rudder: 2, keel: 1, lantern: 1, spyglass: 0 }; // rival.js: the least she is ever rigged
const TRENCH = 260, HELD = 0.6; // rival.js: the trench's size, and the heading she is held on

export function krakenView(q, stage) {
  initProps();
  const warnings = [];
  let moment = q.moment || 'group';
  if (!KRAKEN_MOMENTS.includes(moment)) { warnings.push(`moment=${moment} is not one of ${KRAKEN_MOMENTS.join(', ')}`); moment = 'group'; }
  if (q.at && !KRAKEN_PLACES.includes(q.at)) warnings.push(`at=${q.at} is not a place (${KRAKEN_PLACES.join(', ')})`);
  const group = new THREE.Group();
  stage.add(group);

  const redwing = new Boat(group, { npc: true, profile: SABLE_PROFILE, livery: SABLE_LIVERY });
  const values = Object.fromEntries(UPGRADES.map((U) => [U.key, upgradeValue(REDWING_RIG, U.key)]));
  redwing.applyUpgrades(REDWING_RIG, values);
  redwing.heading = HELD;
  redwing.lookYaw = 0;
  // you, hove to off her bow on the camera's side: the eyes look up from between the two ships
  const you = { pos: seen(0, 70), heading: 0.7 + Math.PI, speed: 0, y: 0 };
  const game = { ...QUIET, scene: group, boat: you, cam: { shake: 0 } };

  const cast = moment === 'group' ? FIVE : [{ moment, ...ONE }];
  const K = seeded(7, () => {
    const K = new Kraken(game, redwing, { x: 0, z: 0, r: TRENCH });
    for (const T of K.tentacles) T.wait = Infinity; // none of its own choosing
    for (let i = 0; i < 240; i++) K.update(STEP, i * STEP); // the creature wakes: its eyes open
    const live = cast.map((C, i) => {
      const T = K.tentacles[i], P = seen(C.u, C.v), a = Math.atan2(ACROSS[0], ACROSS[1]) + C.turn;
      Object.assign(T, { state: 'tele', t: 0, bub: 0, tx: P.x, tz: P.z, dx: Math.sin(a), dz: Math.cos(a) });
      return { T, state: TENTACLE[C.moment][0], into: TENTACLE[C.moment][1], held: false };
    });
    // each one runs on to its moment and is held there while the rest catch up
    for (let i = 0; i < 1200 && live.some((L) => !L.held); i++) {
      for (const L of live) if (L.held) L.T.t -= STEP;
      K.update(STEP, 4 + i * STEP);
      for (const L of live) if (!L.held && L.T.state === L.state && L.T.t >= L.into) L.held = true;
    }
    for (const E of K.eyes) E.blink = 2; // both eyes open, not caught mid-blink
    return K;
  });

  // the views frame the ship and the tentacles, not the bulk under them
  const one = seen(ONE.u, ONE.v);
  // (the box is moved, not the mesh: a place for `view=spot` is measured from the mesh)
  const box = moment === 'group' ? new THREE.BoxGeometry(80, 18, 80).translate(0, 9, 0) : new THREE.BoxGeometry(32, 19, 32).translate(one.x * 0.55, 9.5, one.z * 0.55);
  const frame = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ visible: false }));
  group.add(frame);
  const S = redwing.sizeScale || 1, base = K.tentacles[0];
  const PLACES = {
    coil: { x: Math.sin(HELD) * 2 * S, y: 1.5 * S, z: Math.cos(HELD) * 2 * S, span: 9 * S, yaw: HELD + 0.75, pitch: 0.28 },
    eyes: { x: TOWARDS[0] * 17, y: 1, z: TOWARDS[1] * 17, span: 30, yaw: 0.7, pitch: 0.5 },
    arm: { x: base.tx - base.dx * 6, y: 8.5, z: base.tz - base.dz * 6, span: 24, yaw: 0.7, pitch: 0.12 },
  };
  return {
    group: frame, ground: 'sea', warnings, look: { y: 6 }, spot: PLACES[q.at] || PLACES.arm,
    note: `the kraken: ${moment}${PLACES[q.at] ? ', ' + q.at : ''}`,
    update(dt, t, env) {
      K.update(0, t); // held: the tentacles sway, the coil breathes, the Redwing swings on it
      redwing.relWind = 1.8;
      redwing.wakeMat.uniforms.uLight.value.copy(env.light);
      redwing.animate(dt, t, { angle: 0, strength: 0.6 }, 1, env.night, values);
    },
    dispose() { K.dispose(); redwing.dispose(); frame.geometry.dispose(); frame.material.dispose(); },
  };
}

// ------------------------------------------------------------------- pacer
export const PACER_MOMENTS = ['wait', 'ready', 'run', 'crouch', 'hop', 'search', 'top'];
// Where from, round Sable: [turn from straight ahead of them, pitch, how much is in the picture (m)].
// (a little above level: the ground is seldom flat, and a level camera ends up behind a rise)
const SIDES = { front: [0, 0.16, 3.2], quarter: [0.7, 0.2, 3.2], side: [Math.PI / 2, 0.14, 3.2], back: [Math.PI, 0.16, 3.2], wide: [0.9, 0.32, 13] };
export const PACER_SIDES = Object.keys(SIDES);

export function pacerView(q, stage) {
  initProps();
  const warnings = [];
  let moment = q.moment || 'wait';
  if (!PACER_MOMENTS.includes(moment)) { warnings.push(`moment=${moment} is not one of ${PACER_MOMENTS.join(', ')}`); moment = 'wait'; }
  let side = q.side || 'quarter';
  if (!SIDES[side]) { warnings.push(`side=${side} is not one of ${PACER_SIDES.join(', ')}`); side = 'quarter'; }
  const I = { id: 1, name: 'gallery', seed: Math.round(num(q.seed, 4401)), x: num(q.dist, 2500), z: 0, r: num(q.r, 120), biome: q.biome || 'temperate', landmark: null };
  // (plan=<a level plan's name>: on an island laid out by that plan, on a coast that suits it)
  const lv = generateLevel(I, { quality: 'high', landingAngle: Math.PI / 2, ...(q.plan ? { plan: q.plan } : {}) });
  stage.add(lv.group);

  // you: where the race thinks the player is. On the beach, or keeping pace with Sable so they neither wait nor hurry.
  const sp = lv.spawn, me = { x: sp.x, y: sp.y, z: sp.z };
  const ctl = { pos: me, teleport: (x, y, z) => { me.x = x; me.y = y; me.z = z; } };
  const ashore = { game: { ...QUIET, weather: { windStrength: 0.3 } }, scene: lv.group, ctl, cam: null };
  const race = new LandRace(ashore, lv, { kind: moment === 'search' ? 'relics' : 'summit', profile: SABLE_PROFILE });
  const P = race.pos;
  let clock = 0, pace = false;
  const run = (until, most = 240) => {
    for (let i = 0; i < most * 60; i++) {
      if (pace) { me.x = P.x; me.y = P.y; me.z = P.z; }
      race.update(STEP, (clock += STEP));
      if (until()) return true;
    }
    return false;
  };
  const after = (s) => { const end = clock + s; return () => clock >= end; };
  const seg = () => race.segs[race.si];
  const found = seeded(11, () => {
    if (moment === 'wait') return run(after(1.5));
    race.begin();
    if (moment === 'ready') return run(after(2));
    if (!run(() => race.state === 'racing', 6)) return false;
    if (moment === 'search') return run(() => race.searchT > 0 && race.searchT <= PACE.search - 1);
    pace = true;
    if (moment === 'run') return run(() => { const s = seg(); return s?.k === 'walk' && s.ground && race.dist > 5 && Math.abs(wrapAngle(Math.atan2(s.bx - s.ax, s.bz - s.az) - race.yaw)) < 0.04; });
    if (moment === 'crouch') return run(() => seg()?.k === 'pause' && race.u >= 0.05);
    if (moment === 'hop') return run(() => seg()?.k === 'hop' && race.u >= seg().dur * 0.45);
    if (!run(() => race.si >= race.segs.length)) return false;
    // at the summit: you are still on the way up, three metres back down the way Sable came
    pace = false;
    const back = race.yaw + Math.PI;
    ctl.teleport(P.x + Math.sin(back) * 3, P.y - 0.5, P.z + Math.cos(back) * 3);
    return run(after(1.2));
  });
  if (!found) warnings.push(`this island's route has no ${moment} for Sable: try another seed`);

  // whoever Sable is racing, where the race has them: only while they stand still, and only from
  // further off (close up they stand between Sable and the camera)
  let you = null;
  if ((moment === 'wait' || moment === 'ready') && side === 'wide') {
    you = new Explorer(DEFAULT_PROFILE);
    you.setPose('ground');
    you.root.position.set(me.x, me.y, me.z);
    you.root.rotation.y = moment === 'wait' ? Math.atan2(P.x - me.x, P.z - me.z) : sp.yaw;
    lv.group.add(you.root);
  }
  const standing = { footSpeed: 0, grounded: true, vy: 0, turn: 0, lookRel: you?.root.rotation.y, windRel: Math.PI, windStrength: 0.18 };
  const moving = race.speed > 0.01 || !race.grounded || moment === 'search';
  const ctx = { footSpeed: race.speed, grounded: race.grounded, vy: race.vy, turn: 0, windRel: Math.PI, windStrength: 0.18,
    lookRel: moving ? race.yaw : Math.atan2(me.x - P.x, me.z - P.z) };
  const still = moment === 'crouch'; // a squash that is over in a blink: don't let it run out
  const [turn, pitch, span] = SIDES[side];
  const R = race.searching;
  const spot = R && side === 'wide'
    ? { x: (P.x + R.x) / 2, y: P.y + 0.95, z: (P.z + R.z) / 2, span: Math.hypot(P.x - R.x, P.z - R.z) + 5, yaw: race.yaw + turn, pitch }
    : { x: P.x, y: P.y + 0.95, z: P.z, span, yaw: race.yaw + turn, pitch };
  return {
    group: lv.group, ground: 'sea', warnings, shoal: shoalOf(lv), calm: lv.calm, spot,
    note: `Sable on foot: ${moment}, ${lv.layout.biome}, ${lv.layout.tier} (view=spot)`,
    update(dt, t, env) {
      lv.update?.(dt, t, { night: env.night });
      race.ex.update(still ? 1e-4 : dt, t, ctx);
      you?.update(dt, t, standing);
    },
    freeze(phase) { race.ex.gait = phase; race.ex.update(1e-4, 0, ctx); },
    dispose() { race.dispose(); you?.root.removeFromParent(); you?.dispose(); lv.dispose(); },
  };
}
