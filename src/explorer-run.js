// The explorer on a boulder run (ashore/run.js): a running slide under a bar
// (`duck`), a stagger after hitting something (`stumble`), and flattened under
// the boulder (`flat`). Called by Explorer.update after the pose on foot while
// ctx.run is set: the legs are the run's own, and this lays the body back or
// pitches it forward over them (ashore.js turns the whole figure: a slide lies
// back feet first, a stumble pitches forward, flat is face down) and puts the
// arms where they belong. It uses the explorer's own joints.
import { damp, lerp } from './util.js';

/** ctx: { run: ctl.run { duck, stumble, fell, flat } } */
export function poseRun(ex, dt, t, ctx) {
  dt = Math.min(dt, 1 / 20);
  const R = ctx.run;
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
