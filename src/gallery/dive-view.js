// The gallery's look at a dive (Phase 23.3): a site as the game builds it
// (ashore/dive.js), under the water's own fog, with a ship moored overhead and
// the diver in the gear (explorer-dive.js). `show=dive&view=spot`, with
//   kind   tank (one of everything) | reef | kelp | wreck | ice, as far out as
//          band=easy|medium|hard says; or one made by hand (23.7): court | deep
//   tier   the gear worn, 1-3 (the site's own unless said); ship=<tier> her hull
//   low=1  the Low setting's dressing; who=0 no diver
//   at     where, and what the diver is doing:
//          line (where you arrive, looking along the way) | up (the sea's top and
//          your hull from below) | hull (her keel, closer) | wide (the site from above)
//          bell | column | stalk | chain | current | crack | chest | edge
//                                    stood there as debug.dive() stands you (the chest: as the game's camera sees it)
//          inbell                    in the first air bell, as the game's camera sees you there; bell2 the last;
//                                    turn=<degrees> the way you face as you stop, tall=1 on a phone held upright
//          heads | shelf | wreck | deck | stern | berg | floes | weed
//                                    close on one piece of the set dressing
//          avenue | gate | court | fish | chapel | hall | capitals | throne | plan
//                                    the drowned court's places (kind=court)
//          rocks | lip | down | cliff | turn | gone
//                                    the lip of the Deep's (kind=deep; at=eye is it looking up)
//          diver | helmet | back | walk | float | fall | duck | haul   the diver's poses
//          shoal | ray | ray-fly | octopus | octopus-red | octopus-jet | seahorses |
//          clam | clam-shut | turtleAsleep | seal | eye | jelly | jelly-bump |
//          moray | moray-rear | moray-snap | whale | dolphins | turtles
//                                    what lives there (23.5: dive-life.js), close, each held
//                                    at one moment of what it does; the last three pass overhead
// The note says how much is drawn (triangles and draws, without the ship and
// the diver, which are the game's own).
import * as THREE from 'three';
import { FollowCamera } from '../ashore/camera.js';
import { CharacterController } from '../ashore/controller.js';
import { initProps, propMesh } from '../props.js';
import { buildDiveLevel } from '../ashore/dive.js';
import { TANK, madeSite, spotsOf } from '../ashore/dive-tank-layout.js';
import { diveGear } from '../explorer-dive.js';
import { hoseFor } from '../ashore/dive-air.js';
import { KINDS } from '../dive-rules.js';
import { DIVE } from '../config.js';
import { DiveLife } from '../ashore/dive-creatures.js';

const SPOTS = ['bell', 'column', 'stalk', 'chain', 'current', 'crack', 'chest', 'edge'];
const DRESS = ['heads', 'shelf', 'wreck', 'deck', 'stern', 'berg', 'floes', 'weed'];
const POSES = ['diver', 'helmet', 'back', 'walk', 'float', 'fall', 'duck', 'haul'];
const LIFE = ['shoal', 'ray', 'ray-fly', 'octopus', 'octopus-red', 'octopus-jet', 'seahorses', 'clam', 'clam-shut', 'turtleAsleep', 'seal', 'eye', 'jelly', 'jelly-bump', 'moray', 'moray-rear', 'moray-snap', 'whale', 'dolphins', 'turtles'];
const PASSING = ['whale', 'dolphins', 'turtles'];
// the two made by hand, place by place: where the diver stands (x, z, facing yaw; y the sand's unless given) and the camera's subject, span, yaw, pitch
const T = Math.PI;
const HAND = {
  court: {
    avenue: { me: [0, 2, 0], look: [0, 2, 9, 17, T, 0.12] }, gate: { me: [0, 14, 0], look: [0, 2.6, 18, 13, T, 0.08] }, court: { me: [0, 22, 0], look: [0, 2, 30, 24, T + 0.3, 0.3] },
    fish: { me: [18, 30.8, 0], look: [18.4, 2.2, 32.3, 4.6, T + 0.35, 0.04] }, chapel: { me: [-15, 28.5, -T / 2], look: [-18.6, 1.8, 28.5, 9, T / 2, 0.16] }, hall: { me: [15.5, 30, T / 2], look: [21, 2, 30, 12, -T / 2, 0.12] },
    capitals: { me: [33, 28.2, T, 4.5], look: [33, 4.4, 23, 16, 0.5, 0.25] }, throne: { me: [33, 14.6, T, 3.4], look: [33, 5.6, 11, 11, 0.35, 0.1] }, plan: { me: [0, 0, 0], look: [9, 0, 22, 32, T + 0.35, 0.46, 75] },
  },
  deep: {
    rocks: { me: [-3.5, 14, 0], look: [-1, 2, 22, 20, T, 0.14] }, lip: { me: [0, 42.5, 0], look: [0, 1.4, 44, 9, T + 0.35, 0.3] }, down: { me: 'end', look: [0, -1, 51.5, 13, T, 0.84] },
    cliff: { me: 'end', look: [0, -2.5, 50, 10, 0.75, 0.1] }, eye: { me: 'end', look: [0, -1, 53, 13, T, 0.84], hold: { state: 'look', u: 1, k: 1 } }, turn: { me: 'end', look: [0, -1, 53, 13, T, 0.84], hold: { state: 'turn', u: 0.55, k: 0 } },
    gone: { me: 'end', look: [0, -1, 53, 13, T, 0.84], hold: { state: 'gone', u: 1, k: 0, t: 2.5 } },
  },
};
const PLACED = [...new Set(Object.values(HAND).flatMap((o) => Object.keys(o)))].filter((k) => k !== 'eye');
export const DIVE_PLACES = ['line', 'up', 'hull', 'wide', 'inbell', 'bell2', ...SPOTS, ...DRESS, ...POSES, ...LIFE, ...PLACED];
// what the ship overhead poses at her helm while the diver is down: nobody (as towns.js has it)
const HELD = { update() {} };
export const DIVE_KINDS = ['tank', ...KINDS];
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
  // (the game's own camera, a few seconds after you stop at `s`, in air bell `b` or not)
  const seen = (s, b = null) => {
    const C = new FollowCamera(new THREE.PerspectiveCamera(60, q.tall === '1' ? 0.46 : 1.6, 0.22, 500), level), ctl = new CharacterController(level, DIVE);
    ctl.teleport(s.x, s.y + 0.05, s.z, s.yaw); C.snap(ctl, s.yaw); C.pocket = b;
    for (let i = 0; i < 120; i++) { ctl.update(1 / 30, { wishX: 0, wishZ: 0, run: false }); C.update(1 / 30, ctl, { dx: 0, dy: 0, zoom: 0 }, false); }
    const p = C.camera.position, v = C.camera.getWorldDirection(new THREE.Vector3()), far = 5;
    return { ...P(p.x + v.x * far, p.y + v.y * far, p.z + v.z * far, 2 * far * Math.tan(Math.PI / 6), Math.atan2(-v.x, -v.z), Math.asin(-v.y), 60), exact: true };
  };
  let spot = null;
  // (the chests are the game's, ashore.js: one stood where each is)
  initProps(); // (nothing else has made them when the page opens on a dive)
  for (const c of [level.chest, ...level.chests].filter((c, i, l) => c && l.findIndex((k) => k && k.id === c.id) === i)) { const m = propMesh('chest'); m.position.set(c.x, c.y, c.z); m.rotation.y = c.yaw || 0; m.scale.setScalar(0.55); level.group.add(m); }
  if (at === 'inbell' || at === 'bell2') {
    const b = level.bells[at === 'bell2' ? level.bells.length - 1 : 0];
    me = { x: b.x, y: b.y, z: b.z, yaw: ((parseFloat(q.turn) || 0) * Math.PI) / 180 };
    spot = seen(me, b); dive.bell = true; level.openBell(b.id);
  } else if (at === 'chest' && S.chest) { me = S.chest; spot = seen(me); }
  else if (SPOTS.includes(at)) {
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
    if (at === 'fall') { pose = { footSpeed: 0, grounded: false, vy: -3 }; lift = 1.4; }
    if (at === 'duck') { const b = level.bells.find((q) => R[q.at]?.type === 'ground') || level.bells[0]; if (b) me = { x: b.x, y: b.y, z: b.z, yaw: P0.yaw }; dive.bell = true; }
    if (at === 'haul') { dive.haul = true; pose = { footSpeed: 0, grounded: false, vy: 2 }; lift = 3; }
    const y = me.y + lift;
    spot = at === 'helmet' ? P(me.x, y + 1.62, me.z, 1.5, me.yaw + 0.55, 0.08, 30) : at === 'back' ? P(me.x, y + 1.0, me.z, 3.4, me.yaw + Math.PI - 0.5, 0.12, 30)
      : at === 'duck' ? P(me.x, y + 1.7, me.z, 4.6, me.yaw + 0.7, -0.1, 55) : P(me.x, y + 1.0, me.z, at === 'haul' ? 5 : 3.4, me.yaw + 0.6, 0.1, 30);
  }
  // ---- what lives there: a DiveLife of the gallery's own, held at one moment
  let live = null, hold = () => {}, overhead = null, who = null;
  const place = HAND[level.kind]?.[at];
  if (place) {
    const F = level.line.y, [x, up, z, span, yaw, pitch, fov] = place.look, m = place.me;
    if (m === 'end') { const n = R[R.length - 1]; me = { x: n.x, y: n.y, z: n.z, yaw: 0 }; } else me = { x: m[0], y: m[3] ? F + m[3] : level.groundAt(m[0], m[1]), z: m[1], yaw: m[2] };
    spot = P(x, F + up, z, span, yaw, pitch, fov);
    if (place.hold) {
      live = new DiveLife(level, DIVE);
      const c = live.card('eye');
      hold = () => Object.assign(c, place.hold);
    }
  } else if (PLACED.includes(at)) warnings.push(`kind=${kind} has no ${at} (it has ${Object.keys(HAND[level.kind] || {}).join(', ') || 'none of its own'})`);
  else if (LIFE.includes(at)) {
    const [name, pose2] = at.split('-');
    live = new DiveLife(level, DIVE);
    const c = live.card(name), j = live.jellies[0], m = live.morays[0];
    // (a camera with nothing of the site between it and what it looks at: the first turn from the diver's side that is clear)
    const inside = (c, x, y, z) => (c.type === 'cyl' ? Math.hypot(x - c.x, z - c.z) < c.r + 0.3 && y < (c.y1 ?? c.top ?? 99) && y > (c.y0 ?? -99)
      : c.type === 'obox' ? Math.hypot(x - c.c[0], z - c.c[2]) < Math.hypot(c.h[0], c.h[2]) && Math.abs(y - c.c[1]) < c.h[1] + 0.3
        : x > c.min[0] - 0.3 && x < c.max[0] + 0.3 && y > c.min[1] - 0.3 && y < c.max[1] + 0.3 && z > c.min[2] - 0.3 && z < c.max[2] + 0.3);
    const clear = (x, y, z, span, yaw, pitch, fov) => {
      const dist = span / 2 / Math.tan((fov * Math.PI) / 360), cp = Math.cos(pitch);
      for (let k = 0.25; k <= 1.001; k += 0.075) {
        const qx = x + Math.sin(yaw) * cp * dist * k, qy = y + Math.sin(pitch) * dist * k, qz = z + Math.cos(yaw) * cp * dist * k, g = level.groundAt(qx, qz);
        if ((Number.isFinite(g) && g > qy - 0.2) || level.colliders.some((c) => inside(c, qx, qy, qz))) return false;
      }
      return true;
    };
    const look = (x, y, z, span, yaw, pitch = 0.16, fov = 40, turns = [0.75, -0.75, 0.3, -0.3, 1.3, -1.3, 2, -2, 2.8]) => {
      for (const lift of [0, 0.25, 0.5]) for (const turn of turns) if (clear(x, y, z, span, yaw + turn, pitch + lift, fov)) return P(x, y, z, span, yaw + turn, pitch + lift, fov);
      return P(x, y, z, span, yaw + 0.75, pitch + 0.6, fov);
    };
    const beside = (o, y, span, pitch = 0.16, turns = undefined) => look(o.x, y, o.z, span, Math.atan2(me.x - o.x, me.z - o.z), pitch, 40, turns);
    if (PASSING.includes(name)) {
      overhead = name;
      hold = () => { live.over = { kind: name, u: 0.5, a: P0.yaw + 0.9, off: 1 }; };
      spot = P(level.anchor.x, -level.depth * 0.45, level.anchor.z, level.depth * 1.1, P0.yaw + 2.4, -0.95, 70);
    } else if (name === 'jelly' && j && S.jelly) {
      me = S.jelly;
      spot = look(j.x, j.y + 1, j.z, 4.5, Math.atan2(me.x - j.x, me.z - j.z), 0.12);
      const at0 = { x: j.x, z: j.z, u: j.u };
      hold = () => { j.u = at0.u; live.placeJelly(j); if (pose2) j.puff = 0.9; };
    } else if (name === 'moray' && m && S.moray) {
      me = S.moray;
      hold = () => { if (pose2) { m.state = pose2; m.t = -1e9; m.k = pose2 === 'snap' ? 1 : 0.55; } };
      spot = look(m.x + m.fx * 0.6, m.y + 0.45, m.z + m.fz * 0.6, 3.2, Math.atan2(m.fx, m.fz), 0.2, 40, [0.95, -0.95, 0.6, -0.6, 1.3, -1.3]);
    } else if (c && S[name]) {
      me = S[name];
      who = name === 'clam' && !pose2 || name === 'octopus' || name === 'ray' ? null : { pos: { x: me.x, y: me.y, z: me.z }, vel: { x: 0, y: 0, z: 0 }, yaw: me.yaw, knock() {} };
      if (at === 'ray-fly') hold = () => { c.state = 'fly'; c.u = 0.3; live.stepCard(c, 0, null); };
      if (at === 'octopus-red') hold = () => { c.state = 'rest'; c.k = 1; };
      if (at === 'octopus-jet') hold = () => { c.state = 'jet'; c.u = 0.4; c.k = 1; live.stepCard(c, 0, null); };
      if (name === 'eye') hold = () => { c.state = 'look'; c.k = 1; c.t = 9; live.stepCard(c, 0, null); };
      if (name === 'seal') {
        for (let i = 0; i < 900 && c.state !== 'look'; i++) live.update(1 / 30, who);
        hold = () => { if (c.state === 'look') c.t = 9; };
      }
      const span = { shoal: 6, seal: 4.5, eye: 6, turtleAsleep: 4, ray: 5 }[name] || 3.6;
      if (name === 'eye') spot = P(c.x, c.gy - 0.6, c.z, span, Math.atan2(me.x - c.x, me.z - c.z) + 0.5, 0.95, 45);
      else if (name === 'seal') spot = P((c.px + me.x) / 2, me.y + 1.5, (c.pz + me.z) / 2, span, Math.atan2(c.px - me.x, c.pz - me.z) + Math.PI / 2, 0.05, 40);
      else if (at === 'ray-fly' || at === 'octopus-jet') { hold(); spot = look(c.px, c.py, c.pz, 5, Math.atan2(me.x - c.px, me.z - c.pz), 0.15); }
      // (the seahorses turn away from you: seen from beyond them, you behind)
      else if (name === 'seahorses') spot = beside(c, c.y + 1, 3, 0.1, [2.4, -2.4, 1.8, -1.8, 3.1]);
      else spot = beside(c, c.y + 0.4, span, name === 'ray' ? 0.5 : 0.16);
    } else warnings.push(`this site has no ${name} (it has ${[...live.cards.map((q) => q.kind), j && 'jelly', m && 'moray'].filter(Boolean).join(', ') || 'nothing living'})`);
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
      ship.boat.explorer = HELD;
      try { ship.animate(dt, t, env); } finally { ship.boat.explorer = ex; }
      if (live) { live.update(dt, who, { overhead }); hold(); }
      level.update(dt, t, { eye: env.eye, night: env.night, sun: env.sun, weather: env.weather, height: env.height, life: live, pos: live || level.lipAt ? here : null });
      ex.update(dt, t, { ...pose, turn: 0, windRel: Math.PI, windStrength: 0.2, dive });
      gear.update(here, { line: level.line, top: level.hoseTop, reach: hose.reach, taut: false, out: dive.haul, depth: level.depth }, t, dt);
    },
    dispose() { gear.dispose(); level.dispose(); ship.boat.dispose(); },
  };
}
