// The explorer on a boulder run (ashore/run.js): a running slide under a bar
// (`duck`), a stagger after hitting something (`stumble`), and flattened under
// the boulder (`flat`). Called by Explorer.update after the pose on foot while
// ctx.run is set: the legs are the run's own, and this lays the body back or
// pitches it forward over them (ashore.js turns the whole figure by `runLean`:
// a slide lies back feet first, a stumble pitches forward, flat is face down)
// and puts the arms where they belong. It uses the explorer's own joints.
//
// With an avalanche behind (`chaser`), you slide where you ran, and the pose is
// all this file's (`poseSlide`; the figure is not turned, but for the plunge):
//   seated   sitting on the snow, heels out in front, leaning back, a hand out each side
//   flat     under a bar: on your back, arms in
//   the pop  a jump: knees up off the snow, arms thrown up
//   tumble   a mistake: spinning round on your seat, legs and arms in the air
//   buried   caught: lying in the snow, and one arm straight up out of it in a
//            red mitten, waving
// On the plunge you lie straight against the fall, feet first, as on any ice slide.
import * as THREE from 'three';
import { part, merge, propMaterial, thinOutline } from './props.js';
import { ARM_L2 } from './outfits.js';
import { damp, lerp } from './util.js';

const TAU = Math.PI * 2;
const smooth = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };
const _q = new THREE.Quaternion(), _e = new THREE.Euler();

/** Is this run a slide (an avalanche behind), not a run on foot? */
export function sledding(R) { return !!R && R.chaser === 'avalanche' && R.state !== 'start'; }

/**
 * How far ashore.js turns the whole figure for how the run has you (ctl.run):
 * back (−) or forward (+), in radians, and how quickly it gets there.
 */
export function runLean(R) {
  if (!R) return [0, 10];
  if (R.state === 'plunge') return [-Math.max(0.2, Math.min(0.95, Math.acos(Math.min(1, R.steep)) - 0.25)), 16];
  if (sledding(R)) return [0, 10];
  const want = R.flat ? 1.5 : R.duck ? -1.05 : R.fell ? 0.5 : R.stumble > 0.15 ? 0.42 : 0;
  return [want, R.flat ? 30 : want ? 16 : 10];
}

/** A red mitten with a cream cuff, on the end of an arm (its middle where the hand's is). */
function mitten() {
  const P = [
    part(new THREE.SphereGeometry(1, 10, 8), '#d6453a', { sx: 0.078, sy: 0.1, sz: 0.06, y: -0.02 }),
    part(new THREE.SphereGeometry(1, 8, 6), '#d6453a', { sx: 0.032, sy: 0.05, sz: 0.032, x: 0.075, y: 0.01, rz: -0.6 }),
    part(new THREE.CylinderGeometry(0.066, 0.07, 0.06, 10), '#f3ead8', { y: 0.085 }),
  ];
  const geo = merge(P), g = new THREE.Group();
  for (const p of P) p.dispose();
  g.name = 'mitten';
  g.add(new THREE.Mesh(geo, propMaterial), new THREE.Mesh(geo, thinOutline));
  g.position.y = -ARM_L2;
  return g;
}

/** ctx: { run: ctl.run { state, duck, stumble, fell, flat, air, chaser } } */
export function poseRun(ex, dt, t, ctx) {
  dt = Math.min(dt, 1 / 20);
  const R = ctx.run;
  if (sledding(R)) return poseSlide(ex, dt, t, R);
  if (ex.mitten) ex.mitten.visible = false;
  const duck = ex.runDuck = damp(ex.runDuck || 0, R.duck ? 1 : 0, 16, dt);
  const trip = ex.runTrip = damp(ex.runTrip || 0, !R.flat && (R.stumble > 0.15 || R.fell) ? 1 : 0, 12, dt);
  const flat = ex.runFlat = damp(ex.runFlat || 0, R.flat ? 1 : 0, 30, dt);
  // a slide: curled up off the ground to look where you are going, one hand trailing
  ex.torso.rotation.x += 0.6 * duck + 0.2 * trip - 0.3 * flat;
  ex.head.rotation.x += 0.35 * duck - 0.25 * trip;
  for (const arm of Object.values(ex.arms)) {
    const s = arm.side, S = arm.shoulder.rotation, E = arm.elbow.rotation;
    // sliding: one arm back to steady, the other across; staggering: both thrown out, windmilling; flat: spread wide
    const k = Math.max(duck, trip, flat);
    if (k < 0.01) continue;
    const x = flat > 0.5 ? 0 : trip > duck ? -0.7 + Math.sin(t * 17 + s * 1.3) * 0.7 : s > 0 ? 0.9 : -0.3;
    const z = s * (flat > 0.5 ? 1.5 : trip > duck ? 1.1 + Math.sin(t * 13 + s) * 0.3 : 0.5);
    S.x = lerp(S.x, x, k); S.z = lerp(S.z, z, k);
    E.x = lerp(E.x, flat > 0.5 ? 0 : -0.5, k); E.z = lerp(E.z, 0, k);
  }
  // flattened: as thin as a pancake, a little wider and longer than life
  if (flat > 0.01) {
    const sc = ex.root.scale;
    sc.set(sc.x * (1 + 0.2 * flat), sc.y * (1 + 0.12 * flat), sc.z * (1 - 0.88 * flat));
    ex.root.position.y += 0.1 * flat;
  }
}

// The slide's poses, as numbers to blend between: how high the hips ride over the
// snow (m), how far the hips tip back, where the thighs point (from straight down;
// −π/2 is level, out in front), the knees' bend, the torso's curl forward over the
// hips, the head's nod, and each arm at the shoulder (forward −, out to the side)
// and the elbow.
const POSES = {
  seated: { y: 0.17, back: -0.5, thigh: -1.72, knee: 0.45, curl: 0.34, nod: 0.12, sx: 0.55, sz: 0.6, el: -0.45 },
  flat: { y: 0.13, back: -1.42, thigh: -1.6, knee: 0.06, curl: 0.1, nod: 0.38, sx: 0.12, sz: 0.16, el: -0.1 },
  pop: { y: 0.24, back: -0.22, thigh: -2.25, knee: 1.55, curl: 0.3, nod: 0, sx: -0.5, sz: 2.3, el: -0.35 },
  tumble: { y: 0.2, back: -0.85, thigh: -2.15, knee: 0.7, curl: 0.2, nod: -0.2, sx: -0.6, sz: 1.5, el: -0.3 },
  fell: { y: 0.55, back: 0.3, thigh: -0.5, knee: 0.9, curl: 0.2, nod: -0.3, sx: -2.5, sz: 0.3, el: -0.4 },
  buried: { y: 0.5, back: -1.5, thigh: -1.34, knee: 0.04, curl: 0, nod: 0, sx: 0.1, sz: 0.5, el: 0 },
  luge: { y: 0.84, back: 0, thigh: -0.12, knee: 0.1, curl: 0.12, nod: 0.3, sx: 0.25, sz: 0.3, el: -0.25 },
};
const KEYS = ['y', 'back', 'thigh', 'knee', 'curl', 'nod', 'sx', 'sz', 'el'];

/** Sliding with the snow behind you: the whole pose, from how the run has you. */
function poseSlide(ex, dt, t, R) {
  const W = ex.slideW || (ex.slideW = { seated: 0, flat: 0, pop: 0, tumble: 0, fell: 0, buried: 0, luge: 0, in: 0, now: {} });
  const tumble = !R.flat && !R.fell && R.stumble > 0.02;
  const is = R.flat ? 'buried' : R.state === 'plunge' ? 'luge' : R.fell ? 'fell' : tumble ? 'tumble' : R.air ? 'pop' : R.duck ? 'flat' : 'seated';
  // (each pose's share eases in and out; they always add up to one)
  let sum = 0;
  for (const k of Object.keys(POSES)) { W[k] = damp(W[k], k === is ? 1 : 0, k === 'buried' ? 22 : 14, dt); sum += W[k]; }
  const N = W.now;
  for (const key of KEYS) { N[key] = 0; for (const k of Object.keys(POSES)) N[key] += POSES[k][key] * (W[k] / (sum || 1)); }
  const a = W.in = damp(W.in, 1, 12, dt);   // from whatever you were doing on foot

  // a tumble spins you once round on your seat
  if (tumble) ex.root.rotation.y += TAU * smooth(1 - R.stumble);
  const wob = Math.sin(t * 9) * 0.03 * W.seated, kick = Math.sin(t * 15) * W.tumble;
  const P = ex.pelvis;
  P.position.set(lerp(P.position.x, 0, a), lerp(P.position.y, N.y, a), lerp(P.position.z, 0, a));
  P.quaternion.slerp(_q.setFromEuler(_e.set(N.back + wob, 0, 0)), a);
  for (const L of Object.values(ex.legs)) {
    const s = L.side, flail = kick * 0.3 * s;
    // (the thighs point where they point whatever the hips do: `thigh` is from straight down, in the figure's own space)
    L.hip.quaternion.slerp(_q.setFromEuler(_e.set(N.thigh - N.back + flail + W.fell * Math.sin(t * 13 + s) * 0.5, 0, s * (0.06 + 0.1 * W.pop + 0.2 * W.tumble))), a);
    L.knee.quaternion.slerp(_q.setFromEuler(_e.set(N.knee - flail, 0, 0)), a);
    L.foot.quaternion.slerp(_q.setFromEuler(_e.set(0.25 * W.seated + 0.5 * W.buried + 0.4 * W.luge, 0, 0)), a);
  }
  ex.torso.rotation.x = lerp(ex.torso.rotation.x, N.curl, a);
  ex.torso.rotation.z = lerp(ex.torso.rotation.z, 0, a);
  ex.head.rotation.x = lerp(ex.head.rotation.x, N.nod, a);
  if (!ex.mitten) { ex.mitten = mitten(); ex.arms.right.elbow.add(ex.mitten); }
  ex.mitten.visible = W.buried > 0.4;
  for (const arm of Object.values(ex.arms)) {
    const s = arm.side, S = arm.shoulder.rotation, E = arm.elbow.rotation;
    // buried: the right arm straight up out of the snow, waving; a tumble: both windmilling
    const up = s < 0 ? W.buried : 0, wave = Math.sin(t * 9) * 0.4 * up, mill = Math.sin(t * 16 + s * 1.3) * 0.6 * W.tumble;
    S.x = lerp(S.x, lerp(N.sx, -Math.PI / 2, up) + mill, a);
    S.z = lerp(S.z, lerp(s * N.sz, wave, up), a);
    E.x = lerp(E.x, lerp(N.el, 0, up), a); E.z = lerp(E.z, 0, a);
  }
}

/**
 * Off the run: the slide's pose lets go (Explorer.update calls this when ctx.run is gone). `ctx.shake` (0-1, out
 * between the horns: run-play.js): shaking the snow off, as a dog does, head first and the rest after.
 */
export function restRun(ex, dt = 0, t = 0, ctx = null) {
  if (ex.slideW) { for (const k of Object.keys(POSES)) ex.slideW[k] = 0; ex.slideW.in = 0; }
  if (ex.mitten) ex.mitten.visible = false;
  const k = ctx?.shake || 0;
  if (k <= 0.001) return;
  const w = t * 26;
  ex.head.rotation.z += Math.sin(w + 0.7) * 0.32 * k;
  ex.torso.rotation.z += Math.sin(w) * 0.16 * k;
  ex.torso.rotation.y = (ex.torso.rotation.y || 0) + Math.sin(w + 1.4) * 0.22 * k;
  for (const arm of Object.values(ex.arms)) {
    arm.shoulder.rotation.z += arm.side * (0.55 + 0.25 * Math.sin(w + arm.side)) * k;
    arm.elbow.rotation.x -= 0.5 * k;
  }
}

/**
 * White with snow, `k` of the way (0: as you were): out between the horns, the powder settles on you from hat to
 * boots (run-play.js). The explorer's own clothes and skin are lit white; the face and the mitten are left alone.
 * (The material is the one every character on foot shares; ashore there is only you.)
 */
export function dustWith(ex, k) {
  if (!ex.dustMats) {
    ex.dustMats = new Set();
    ex.root.traverse((o) => { if (o.isMesh && o.material?.emissive && o.material !== ex.faceMat && o.material !== propMaterial) ex.dustMats.add(o.material); });
  }
  for (const m of ex.dustMats) m.emissive.setRGB(0.74 * k, 0.78 * k, 0.84 * k);
}
