// A day and a night of a town's people (ashore/town-crowd.js) at three frame rates, with you in the way: for the
// `townfolk` check's towns and the `campfolk` check's four looks of New Saltmarsh.
import { load } from './source.mjs';

/**
 * Five minutes of `people` on level L at 30, 60 and 144 frames a second, you standing on their walks and walking at them, dark from
 * 200 s to 260 s. What went wrong, as lines: somebody in a wall, furniture or the water, a walker off the paving (but a foot on the
 * grass at a corner, or to go round you), anybody who jumps, stands in you or stops for good, or is out or in, or by the fire, at the wrong hour.
 */
export async function dayAndNight(name, L, people) {
  const P = await load('town-people.js'), { Crowd, CROWD } = await load('ashore/town-crowd.js'), errors = [], expect = (ok, msg) => { if (!ok) errors.push(msg); };
  for (const fps of [30, 60, 144]) {
    const K = new Crowd(L, people), walkers = K.list.filter((Q) => Q.route), bad = new Map(), gone = new Map(walkers.map((Q) => [Q, 0]));
    const note = (Q, what) => bad.set(`${Q.id} ${what}`, (bad.get(`${Q.id} ${what}`) || 0) + 1);
    let me = { x: 0, y: 0, z: 300 }, since = 0, aim = null;
    K.settle(0, me);
    for (let f = 0; f < fps * 300; f++) {
      const t = f / fps, Q = walkers[Math.floor(t / 15) % walkers.length], night = t > 200 && t < 260 ? 1 : 0;
      since += 1 / fps;
      if (f % (fps * 15) === 0) { const A = K.point(Q, Math.max(0, Math.min(Q.len, Q.at + Q.dir * 5))); me = { x: A.x, y: L.groundAt(A.x, A.z), z: A.z }; since = 0; aim = Math.floor(t / 15) % 2 ? Q : null; }
      // (every other time you walk straight at them)
      if (aim) { const d = Math.hypot(aim.now.x - me.x, aim.now.z - me.z), s = Math.min(d, 1.5 / fps); if (d > 0.9 && since > 1) { const x = me.x + ((aim.now.x - me.x) / d) * s, z = me.z + ((aim.now.z - me.z) / d) * s; if (P.roomAt(L, x, z)) me = { x, y: L.groundAt(x, z), z }; } }
      // (`since`: you are set down somewhere new every 15 s, and whoever was going round you has a second to come back onto the path)
      const was = K.list.map((q) => [q.now.x, q.now.z, q.now.late]);
      K.update(1 / fps, me, night, () => false);
      K.list.forEach((q, i) => {
        const n = q.now, step = Math.hypot(n.x - was[i][0], n.z - was[i][1]);
        if (!n.out || n.late !== was[i][2]) return;
        if (step * fps > Math.max(q.pace || 0, 0) + 5) note(q, 'jumps');
        if (q.route) gone.set(q, gone.get(q) + step);
        if (q.kind === 'grandma' || q.kind === 'sable' || q.perch) return;   // (none of them on the ground, and none of them moves)
        if (n.sit) { if (step > 1e-6 || !L.seats.flat().some((S) => Math.hypot(S.x - n.x, S.z - n.z) < 0.01)) note(q, 'sits on nothing, or slides about'); return; }
        if (f % 4 === 0 && !P.roomAt(L, n.x, n.z, 0.22)) note(q, 'is in something, or at an edge');
        if (q.route && f % 4 === 0 && since > 1 && Math.hypot(n.x - me.x, n.z - me.z) > 4 && ![[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]].some(([u, v]) => L.paveAt(n.x + u, n.z + v))) note(q, 'is off the paving, and not to go round you');
        if (Math.abs(n.y - L.groundAt(n.x, n.z)) > 0.01) note(q, 'is off the ground');
        if (since > 2 && Math.hypot(n.x - me.x, n.z - me.z) < 0.35) note(q, 'stands in you');
      });
      if (night && t > 250) for (const q of K.list) if ((q.now.out !== !!q.night || (q.eve && !q.now.late)) && Math.hypot(q.now.x - me.x, q.now.z - me.z) > CROWD.change) note(q, 'is out or in at the wrong hour');
    }
    for (const [what, k] of bad) errors.push(`${name} at ${fps} a second: the ${what} (${k} frames)`);
    for (const [Q, d] of gone) expect(d > (Q.night ? 300 : 230) * Q.pace * 0.25, `${name} at ${fps} a second: the ${Q.id} walked only ${d.toFixed(0)} m in five minutes`);
  }
  return errors;
}
