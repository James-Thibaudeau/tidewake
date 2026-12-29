// The people of the gallery's `street` subject (Phase 22.4, and New Saltmarsh's 26.4): a town's, stood up and moving as the
// game has them, and `meet=<id>` looked in the face, `turn` degrees round them. street-view.js lays the town they are in.
import { PEOPLE, placePeople } from '../town-people.js';
import { Crowd } from '../ashore/town-crowd.js';
import { inPlan, spanOf } from '../ashore/town-ways.js';
import { TownFolk } from '../ashore/town-folk-art.js';

const NOBODY = { x: 0, y: -99, z: 0 };

/** `port`'s people on `level` (as it is walked), `guests` among them, drawn into `root`: null with `folk=0`, or where nobody lives. `frame(eye, at)`: the gallery's spot for a camera. */
export function streetFolk({ root, level, port, guests, q, low, warnings, frame }) {
  if (!level || !PEOPLE[port] || q.folk === '0') return null;
  const { people, errors } = placePeople(level, port, guests);
  warnings.push(...errors);
  const crowd = new Crowd(level, people), art = new TownFolk(crowd.list, { low }), met = q.meet ? crowd.list.find((P) => P.id === q.meet) || null : null;
  root.add(art.group);
  if (q.meet && !met) warnings.push(`meet=${q.meet} is nobody in ${port} (${crowd.list.map((P) => P.id).join(', ')})`);
  let me = NOBODY, looked = false, spot = null;
  // (met: their face, from as near as you'd stand to talk)
  const facing = () => {
    const N = met.now;
    // (two who talk to each other are looked at from the side: the other would be in the way)
    const pair = crowd.list.some((P) => P !== met && P.now.out && Math.hypot(P.now.x - N.x - Math.sin(N.yaw) * 1.3, P.now.z - N.z - Math.cos(N.yaw) * 1.3) < 0.7);
    const s = met.look.size || 1, tall = N.window || met.fixed ? 1.35 : N.sit ? 0.62 : 0.98 * s;
    // (from the front, or from the first side there is nothing standing between; whoever sits by a fire is seen past its pot)
    const clear = (deg) => { for (let r = 0.7; r <= 2.9; r += 0.2) { const w = N.yaw + (deg * Math.PI) / 180, x = N.x + Math.sin(w) * r, z = N.z + Math.cos(w) * r, y = N.y + tall + (r / 2.7) * 0.45; if (level.colliders.some((c) => { const [lo, hi] = spanOf(c); return lo < y && hi > y && inPlan(c, x, z, 0.12); })) return false; } return true; };
    const from = q.turn != null && q.turn !== '' ? +q.turn || 0 : pair ? -60 : [0, 35, -35, 70, -70].slice(N.sit ? 3 : 0).find(clear) ?? 0, a = N.yaw + (from * Math.PI) / 180;
    return { ...frame({ x: N.x + Math.sin(a) * 2.7, y: N.y + tall + 0.45, z: N.z + Math.cos(a) * 2.7 }, { x: N.x, y: N.y + tall, z: N.z }), me: null };
  };
  const eye = () => ({ x: spot.x + Math.sin(spot.yaw) * 3, y: spot.y + 1, z: spot.z + Math.cos(spot.yaw) * 3 });
  const settle = (night) => { crowd.settle(night, me); if (met) Object.assign(spot, facing()); };
  return {
    crowd, art, met, facing,
    /** Everybody where this hour has them, seen from `at` (street-view.js's spot, which follows whoever is met). */
    start(at, night) { spot = at; me = met || !at.me ? NOBODY : at.me; looked = night > 0.5; settle(night); art.update(eye(), 0, level.groundAt); },
    update(dt, t, night) {
      // (settled at the picture's own hour; then they go about their day, but whoever is being looked at stays put)
      if (looked !== night > 0.5) { looked = night > 0.5; settle(night); }
      if (met) { met.held = 0; if (met.route) met.wait = 9; }
      crowd.update(dt || 0, me, night, () => false);
      art.update(eye(), t, level.groundAt);
    },
    dispose() { art.dispose(); },
  };
}
