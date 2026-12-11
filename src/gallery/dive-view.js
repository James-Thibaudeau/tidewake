// The gallery's look at a dive (Phase 23.3): a site as the game builds it
// (ashore/dive.js), under the water's own fog, with a ship moored overhead and
// the diver in the gear (explorer-dive.js). `show=dive&view=spot`, with
//   kind   tank (one of everything) | reef | kelp | wreck | ice, as far out as
//          band=easy|medium|hard says
//   tier   the gear worn, 1-3 (the site's own unless said); ship=<tier> her hull
//   low=1  the Low setting's dressing; who=0 no diver
//   at     where, and what the diver is doing:
//          line (where you arrive, looking along the way) | up (the sea's top and
//          your hull from below) | hull (her keel, closer) | wide (the site from above)
//          bell | column | stalk | chain | current | crack | chest | edge
//                                    stood there as debug.dive() stands you
//          heads | shelf | wreck | deck | stern | berg | floes | weed
//                                    close on one piece of the set dressing
//          diver | helmet | back | walk | float | duck | haul   the diver's poses
// The note says how much is drawn (triangles and draws, without the ship and
// the diver, which are the game's own).
import { buildDiveLevel } from '../ashore/dive.js';
import { TANK, madeSite, spotsOf } from '../ashore/dive-tank-layout.js';
import { diveGear } from '../explorer-dive.js';
import { hoseFor } from '../ashore/dive-air.js';
import { LAID } from '../dive-rules.js';

const SPOTS = ['bell', 'column', 'stalk', 'chain', 'current', 'crack', 'chest', 'edge'];
const DRESS = ['heads', 'shelf', 'wreck', 'deck', 'stern', 'berg', 'floes', 'weed'];
const POSES = ['diver', 'helmet', 'back', 'walk', 'float', 'duck', 'haul'];
export const DIVE_PLACES = ['line', 'up', 'hull', 'wide', ...SPOTS, ...DRESS, ...POSES];
export const DIVE_KINDS = ['tank', ...LAID];
export const DIVE_BANDS = ['easy', 'medium', 'hard'];

/** `shipFor(stage, tier)` makes the ship overhead: { boat, animate(dt, t, env) } (subjects.js). */
export function diveView(q, stage, shipFor) {
  const warnings = [];
  let kind = q.kind || 'tank', at = q.at || 'line', band = q.band || 'medium';
  if (!DIVE_KINDS.includes(kind)) { warnings.push(`kind=${kind} is not one of ${DIVE_KINDS.join(', ')}`); kind = 'tank'; }
  if (!DIVE_BANDS.includes(band)) { warnings.push(`band=${band} is not one of ${DIVE_BANDS.join(', ')}`); band = 'medium'; }
  if (!DIVE_PLACES.includes(at)) { warnings.push(`at=${at} is not one of ${DIVE_PLACES.join(', ')}`); at = 'line'; }
  const site = kind === 'tank' ? TANK : madeSite(kind, band);
  const level = buildDiveLevel(kind === 'tank' ? {} : { site }, { quality: q.low === '1' ? 'low' : 'high' });
  stage.add(level.group);
  const tier = Math.min(3, Math.max(1, parseInt(q.tier, 10) || level.tier)), hose = hoseFor(tier);
  const ship = shipFor(level.group, parseInt(q.ship, 10) || 2), ex = ship.boat.explorer;
  level.moor(ship.boat);
  level.group.add(ex.root);
  ex.setPose('ground');
  ex.root.visible = q.who !== '0';
  const gear = diveGear(ex, level.group, tier);

  // ---- where the diver stands, and what they are doing
  const S = spotsOf(level, hose.reach), R = level.route, P0 = level.spawn;
  const piece = (test) => level.pieces.find(test);
  let me = { ...P0 }, pose = { footSpeed: 0, grounded: true, vy: 0 }, dive = { bell: false, haul: false }, lift = 0;
  const P = (x, y, z, span, yaw, pitch, fov = 55) => ({ x, y, z, span, yaw, pitch, fov });
  // (behind and to one side, as the game's camera follows)
  const follow = (s, span = 9, pitch = 0.22, off = 0.55) => P(s.x, s.y + 1.3, s.z, span, s.yaw + Math.PI + off, pitch);
  let spot = null;
  if (SPOTS.includes(at)) {
    if (!S[at]) warnings.push(`this site has no ${at} (it has ${Object.keys(S).join(', ')})`);
    else { me = S[at]; spot = follow(me, at === 'bell' ? 7 : at === 'edge' ? 14 : 10); if (at === 'bell') dive.bell = true; }
  } else if (at === 'up') spot = P(level.anchor.x, -level.depth * 0.45, level.anchor.z, level.depth * 1.25, P0.yaw + 2.4, -1.05, 70);
  else if (at === 'hull') spot = P(level.hoseTop.x, -1.6, level.hoseTop.z, 15, P0.yaw + 2.2, -0.5);
  else if (at === 'wide') { const n = R[Math.min(2, R.length - 1)]; spot = P(n.x, n.y + 1, n.z, Math.min(24, (-2 - n.y) / Math.sin(0.42)), P0.yaw + 0.8, 0.42, 60); }
  else if (DRESS.includes(at)) {
    const way = (p) => R.find((n) => n.piece === p) || R[1];
    const near = (p, span, pitch = 0.2, turn = 1.1) => { if (!p) return null; const n = way(p), a = Math.atan2(n.x - p.cx, n.z - p.cz); return P(p.cx, p.top - 0.4, p.cz, span, a + turn, pitch); };
    const hull = level.pieces.filter((p) => p.look === 'wreck' && p.kind === 'plank');
    if (at === 'heads') spot = near(piece((p) => p.kind === 'stack'), 8);
    else if (at === 'shelf') spot = near(piece((p) => p.kind === 'shelf'), 14, 0.15);
    else if (at === 'deck') spot = near(hull[0], 12, 0.45);
    else if (at === 'wreck' && hull.length) spot = P((hull[0].cx + hull[2].cx) / 2, hull[0].top - 1, (hull[0].cz + hull[2].cz) / 2, 26, -hull[0].rot + 0.5, 0.18);
    else if (at === 'stern') spot = near(hull[2], 13, 0.2, Math.PI * 0.75);
    else if (at === 'berg') spot = near(piece((p) => p.hollow), 16, 0.1);
    else if (at === 'floes') spot = P(P0.x, -level.depth * 0.4, P0.z, level.depth * 1.3, P0.yaw + 1, -0.9, 70);
    else if (at === 'weed') { const n = R[Math.min(3, R.length - 1)]; spot = P(n.x, n.y + 1.5, n.z, 12, P0.yaw + 2.6, 0.08); me = { x: n.x, y: n.y, z: n.z, yaw: P0.yaw }; }
    if (!spot) warnings.push(`this site has nothing for at=${at}`);
  } else if (POSES.includes(at)) {
    // out on open sand (the hose's edge, turned back towards the site), so nothing stands between the camera and you
    if (S.edge) me = { ...S.edge, yaw: S.edge.yaw + Math.PI };
    if (at === 'walk') pose.footSpeed = 2.4;
    if (at === 'float') { pose = { footSpeed: 1.5, grounded: false, vy: 1.5 }; lift = 1.4; }
    if (at === 'duck') { const b = level.bells.find((q) => R[q.at]?.type === 'ground') || level.bells[0]; if (b) me = { x: b.x, y: b.y, z: b.z, yaw: P0.yaw }; dive.bell = true; }
    if (at === 'haul') { dive.haul = true; pose = { footSpeed: 0, grounded: false, vy: 2 }; lift = 3; }
    const y = me.y + lift;
    spot = at === 'helmet' ? P(me.x, y + 1.62, me.z, 1.5, me.yaw + 0.55, 0.08, 30) : at === 'back' ? P(me.x, y + 1.0, me.z, 3.4, me.yaw + Math.PI - 0.5, 0.12, 30)
      : at === 'duck' ? P(me.x, y + 1.7, me.z, 4.6, me.yaw + 0.7, -0.1, 55) : P(me.x, y + 1.0, me.z, at === 'haul' ? 5 : 3.4, me.yaw + 0.6, 0.1, 30);
  }
  spot ||= follow(P0, 11, 0.2, 0.5);
  const here = { x: me.x, y: me.y + lift, z: me.z };
  ex.root.position.set(here.x, here.y, here.z);
  ex.root.rotation.set(0, me.yaw || 0, 0);

  const C = level.counts;
  return {
    group: level.group, ground: 'none', warnings, spot,
    under: level.dive,
    note: `a dive: ${site.id} (${level.kind}, ${level.depth} m, gear ${tier}); ${C.tris.toLocaleString('en')} triangles in ${C.draws} draws${q.low === '1' ? ' on Low' : ''}, without the ship and the diver`,
    update(dt, t, env) {
      ship.animate(dt, t, env);
      level.update(dt, t, { eye: env.eye, night: env.night, sun: env.sun, weather: env.weather, height: env.height });
      ex.update(dt, t, { ...pose, turn: 0, windRel: Math.PI, windStrength: 0.2, dive });
      gear.update(here, { line: level.line, top: level.hoseTop, reach: hose.reach, taut: false, out: dive.haul, depth: level.depth }, t, dt);
    },
    dispose() { gear.dispose(); level.dispose(); ship.boat.dispose(); },
  };
}
