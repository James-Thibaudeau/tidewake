// The gallery's `street` subject (Phase 22.3): a port's town on foot, as the game's own world and
// streamer build it at sea, with the near kit (ashore/town-art.js) on top and its ground
// textured, seen from where you would stand: an explorer at each place, looking at its door; up
// the main street; on the square; under the washing in a lane; and from the bench at the top of the way up,
// sitting there, as the game frames it (town-tops.js; `tall=1` as on a phone held upright), your ship at the pier (`ship`, its tier: 3). `port` picks the town (one whose style has a near kit),
// `at` the place, `low=1` the Low town (a phone's), `who=0` no explorer. Its people are in it (22.4), as
// the hour has them, with Sable, Grandma, and whoever of his crew and the castaways lives there, as if
// they had all come home: `folk=0` leaves them out, and `meet=<id>` (shipwright, paint, chandler, board,
// tailor, grandma, sable, chips, goat, or a townsperson's id in town-people.js) looks one in the face, `turn` degrees round them. The note gives the town on foot by count (draws and triangles)
// against NEAR_BUDGET, people and all.
// `port=New Saltmarsh` is the refugees' camp (Phase 26: campView below) at `grown=0-3`, the look it has got to, with places of its own (CAMP_PLACES).
import * as THREE from 'three';
import { Explorer } from '../explorer.js';
import { DEFAULT_PROFILE } from '../cosmetics.js';
import { initProps } from '../props.js';
import { IslandStreamer } from '../world.js';
import { drawnHeight } from '../island-forms.js';
import { PORTS } from '../town-styles.js';
import { laidTop } from '../town-shapes.js';
import { NEAR_BUDGET, NEAR_KITS } from '../town-near.js';
import { buildTownLevel, surfaceAt } from '../ashore/town-level.js';
import { buildTownNear } from '../ashore/town-art.js';
import { TOPS, topOf, viewOf, benchOf } from '../town-tops.js';
import { FollowCamera } from '../ashore/camera.js';
import { CharacterController } from '../ashore/controller.js';
import { inPlan, spanOf, TOWN_WALK } from '../ashore/town-ways.js';
import { findPort, portNames } from './ports.js';
import { Boat } from '../boat.js';
import { MAX_TIER } from '../boat/parts.js';
import { ASHORE, ERUPTION, UPGRADES, upgradeValue } from '../config.js';
import { PEOPLE, guestsAt, livesAt, placePeople } from '../town-people.js';
import { streetPeople } from './sheets.js';
import { NAMES } from '../eruption-text.js';
import { buildCampLevel } from '../ashore/camp-level.js';
import { buildCampNear } from '../ashore/camp-art.js';
import { Crowd } from '../ashore/town-crowd.js';
import { TownFolk } from '../ashore/town-folk-art.js';

/** Where `at` can stand: the pier, the quay, each place, the main street, the square, a lane, the view from the bench and whoever sits there, the paving underfoot, the foot of the way up, its top, a frozen pond, the bull ring (up the path to it, before its gate, coming out onto its sand, on the sand). */
export const STREET_PLACES = ['pier', 'quay', 'shipwright', 'paint', 'chandler', 'board', 'tailor', 'grandma', 'main', 'square', 'lane', 'bench', 'seat', 'paving', 'foot', 'top', 'pond', 'springs', 'spur', 'path', 'gate', 'ring', 'sand', 'door', 'storey0', 'storey1', 'storey2', 'storey3', 'storey4', 'gallery'];
/** …and in New Saltmarsh: the pier, each place, along the beach, a fire, the washing, the far side of the pier, the stack and the crane by it, the row of lots, a frame, a finished house's steps, the gardens, the tower from below, the foot of its stair, the stair, its top, the bench's view and whoever sits there. */
export const CAMP_PLACES = ['pier', 'shipwright', 'chandler', 'tailor', 'paint', 'board', 'beach', 'fire', 'washing', 'west', 'row', 'frame', 'house', 'beds', 'tower', 'foot', 'stair', 'top', 'bench', 'seat'];
const NEAR_PORTS = Object.keys(PORTS).filter((k) => PORTS[k].ready && NEAR_KITS[PORTS[k].style]);
export const STREET_PARAMS = ['port', 'at', 'low', 'who', 'folk', 'meet', 'turn', 'ship', 'tall', 'took', 'grown'];
export const streetControls = (port) => [['port', [...NEAR_PORTS, NAMES.new]], ['at', port === NAMES.new ? CAMP_PLACES : STREET_PLACES], ...(port === NAMES.new ? [['grown', ['0', '1', '2', '3']]] : []), ['meet', streetPeople(port)], ['low', ['1']], ['who', ['0']], ['folk', ['0']], ['ship', Array.from({ length: MAX_TIER + 1 }, (_, i) => String(i))], ['tall', ['1']], ['took', ['1']]];

const FOV = 55;
const centreOf = (c) => (c.type === 'box' ? [(c.min[0] + c.max[0]) / 2, (c.min[2] + c.max[2]) / 2] : c.type === 'cyl' ? [c.x, c.z] : [c.c[0], c.c[2]]);
/** A spot frame for the gallery's camera: from the eye E, looking at the target A (island space). */
function frame(E, A) {
  const dx = E.x - A.x, dy = E.y - A.y, dz = E.z - A.z, h = Math.hypot(dx, dz), d = Math.hypot(h, dy);
  return { x: A.x, y: A.y, z: A.z, yaw: Math.atan2(dx, dz), pitch: Math.atan2(dy, h), span: 2 * d * Math.tan((FOV * Math.PI) / 360), fov: FOV };
}
// someone standing at P facing `yaw`, seen from behind and above as the ashore camera has them (closer in where
// a building stands behind them: `walled(x, z)` says where one does; it swings round them a little before it comes in)
const behind = (P, yaw, back = 4.6, up = 2.3, ahead = 2.2, walled = () => false) => {
  const f = [Math.sin(yaw), Math.cos(yaw)];
  const clear = (e, b) => { for (let t = 0.15; t <= 1; t += 0.1) if (walled(P.x - e[0] * b * t, P.z - e[1] * b * t)) return false; return true; };
  let best = null;
  for (const turn of [0, 0.35, -0.35, 0.7, -0.7]) {
    const e = [Math.sin(yaw + turn), Math.cos(yaw + turn)];
    let b = back;
    while (b > 1.5 && !clear(e, b)) b -= 0.25;
    if (b < back && b > 2.1) b -= 0.5;   // (the picture's edge needs a little more room than its middle)
    if (!best || b > best.b + 0.5) best = { e, b };
    if (b >= back * 0.7) break;
  }
  const { e, b } = best;
  return frame({ x: P.x - e[0] * b, y: P.y + up, z: P.z - e[1] * b }, { x: P.x + f[0] * ahead, y: P.y + 1.3, z: P.z + f[1] * ahead });
};

/** Your ship at island I's pier, of tier `ship` (3), her sails furled. */
function shipAt(root, I, ship) {
  const boat = new Boat(root, { npc: true }), tier = Math.max(0, Math.min(MAX_TIER, Number.parseInt(ship ?? '3', 10) || 0)), levels = Object.fromEntries(UPGRADES.map((U) => [U.key, tier]));
  const values = Object.fromEntries(UPGRADES.map((U) => [U.key, upgradeValue(levels, U.key)]));
  boat.applyUpgrades(levels, values);
  boat.setCharacterVisible(false);
  boat.place(I.dock.x - I.x, I.dock.z - I.z, I.dock.heading);
  boat.sailLevel = 0; boat.sailVis = 0.06;
  return { boat, values };
}
/** An explorer standing at `me`, or sitting there (`sit`). */
function standAt(me, sit = false) {
  const E = new Explorer(DEFAULT_PROFILE);
  E.setPose('ground');
  E.root.position.set(me.x, me.y, me.z);
  E.root.rotation.y = me.yaw;
  E.update(1e-4, 0, { footSpeed: 0, grounded: true, vy: 0, turn: 0, lookRel: 0, windRel: Math.PI, windStrength: 0.3, sit: sit ? { k: 1, back: TOWN_WALK.bench.sit, high: TOWN_WALK.bench.h } : null });
  return E;
}

export function streetView(q, stage, worldOf) {
  initProps();
  if (q.port === NAMES.new) return campView(q, stage, worldOf);
  const warnings = [], W = worldOf(), name = q.port || 'Port Haven';
  const root = new THREE.Group(), holder = new THREE.Group(), low = q.low === '1';
  const found = findPort(name, W);
  let I = found?.I;
  if (!I) { warnings.push(`port=${name} is not a port (${portNames(W).join(', ')})`); I = W.home; }
  if (!NEAR_PORTS.includes(I.name)) { warnings.push(`${I.name} has no near kit yet (${NEAR_PORTS.join(', ')}): its town is drawn as from the sea`); }
  holder.position.set(-I.x, 0, -I.z);
  root.add(holder);
  stage.add(root);
  const S = new IslandStreamer(holder, found?.W || W, low ? 'low' : 'high');
  S.build(I);
  const rec = S.built.get(I), A = S.anims.find((X) => X.town), sea = A?.town;
  for (const o of rec.lod.outline) o.visible = true;
  for (const o of rec.lod.detail) o.visible = true;
  for (const o of rec.lod.far) o.visible = false;
  const L = A ? buildTownLevel(I, { ground: drawnHeight(I), paved: laidTop(sea.mesh.ground), layout: A.layout }) : null;
  const near = L ? buildTownNear({ level: L, sea, low, parcel: q.took === '1' ? null : topOf(I.name).wrap }) : null;
  if (near) { root.add(near.group); near.show(true); }   // (the level is in the island's own space, as the explorer is)

  // your ship at the pier, for the view from the bench (or asked for)
  let boat = null, values = null;
  if (L && (q.at === 'bench' || q.ship != null)) {
    ({ boat, values } = shipAt(root, I, q.ship));
  }

  // ---- the places
  const PLACES = {};
  let stand = null;
  if (L) {
    // (a building, or anything standing on the ground taller than the explorer's waist, of the level's or the near kit's)
    const tall = [...L.colliders, ...(near?.solids || [])].filter((c) => { const [b, t] = spanOf(c), g = L.groundAt(...centreOf(c)); return t > g + 1.0 && b < g + 1.0; });
    const T = L.town, racks = T.things.filter((K) => /Rack|stall|washing/.test(K.kind)), walled = (x, z) => T.lots.some((O) => {
      const c = Math.cos(O.yaw), s = Math.sin(O.yaw), dx = x - O.x, dz = z - O.z;
      return Math.abs(dx * c - dz * s) < O.hw + 0.6 && Math.abs(dx * s + dz * c) < O.hd + 0.6;
    }) || tall.some((c) => inPlan(c, x, z, 0.3)) || racks.some((K) => Math.hypot(K.x - x, K.z - z) < 1.4);
    const at = (P, yaw, [back, up, ahead] = []) => ({ ...behind(P, yaw, back, up, ahead, walled), me: { ...P, yaw } });
    PLACES.pier = at(L.spawn, L.spawn.yaw, [5.5, 2.6, 6]);
    for (const Q of L.places) PLACES[Q.id] = at(Q, Q.yaw);
    // the quay: from its middle on the far side of the pier from the shipwright, looking along it towards him
    const ship = L.places.find((Q) => Q.id === 'shipwright'), qp = T.at(-Math.sign(ship.lot.s) * 6, 8), qy = L.groundAt(qp.x, qp.z);
    PLACES.quay = at({ x: qp.x, y: qy, z: qp.z }, Math.atan2(ship.x - qp.x, ship.z - qp.z), [5, 2.4, 6]);
    // up the main street from its foot
    const main = T.paving.find((P) => P.kind === 'main'), m0 = main.pts[1], m1 = main.pts[main.pts.length - 1];
    PLACES.main = at({ x: m0.x, y: L.groundAt(m0.x, m0.z), z: m0.z }, Math.atan2(m1.x - m0.x, m1.z - m0.z), [5, 2.2, 8]);
    // the square: from a corner by the sea, across to its pump
    const pump = near?.near.items.find((X) => X.kind === (near.near.kit.instead?.pump || 'pump'))?.M || { x: T.square.x, y: L.groundAt(T.square.x, T.square.z), z: T.square.z };
    // (the first corner with a clear view of the pump: a feature may stand in the square)
    const sq = T.square, onSq = ([u, v]) => [sq.x + Math.cos(sq.yaw) * u + Math.sin(sq.yaw) * v, sq.z - Math.sin(sq.yaw) * u + Math.cos(sq.yaw) * v];
    const sees = (p) => Math.hypot(pump.x - p[0], pump.z - p[1]) > 4 && [0, 0.2, 0.4, 0.6, 0.8].every((t) => !walled(p[0] + (pump.x - p[0]) * t, p[1] + (pump.z - p[1]) * t));
    const corners = [...(I.village ? [[-0.32, -0.35]] : []), [0, 0.8], [0.6, 0.7], [-0.6, 0.7], [0.8, 0], [-0.8, 0], [0.6, -0.7], [-0.6, -0.7]].map(([u, v]) => onSq([u * sq.hw, v * sq.hd]));
    const c = corners.find(sees) || corners[0], toPump = Math.atan2(pump.x - c[0], pump.z - c[1]);
    PLACES.square = at({ x: c[0], y: L.groundAt(c[0], c[1]), z: c[1] }, toPump, [4.5, 2.4, Math.hypot(pump.x - c[0], pump.z - c[1]) * 0.6]);
    // a lane with washing across it: along the lane, under the line
    const cord = near?.near.cords[0];
    if (cord) {
      const mx = (cord.a[0] + cord.b[0]) / 2, mz = (cord.a[2] + cord.b[2]) / 2, ux = cord.b[0] - cord.a[0], uz = cord.b[2] - cord.a[2], l = Math.hypot(ux, uz);
      const P = { x: mx + (uz / l) * 7, z: mz - (ux / l) * 7 };
      P.y = L.groundAt(P.x, P.z);
      PLACES.lane = at(P, Math.atan2(mx - P.x, mz - P.z), [4.2, 1.9, 7]);
    }
    // sitting on the bench at the top of the way up, as the game frames it
    const B = L.way.bench, f = [Math.sin(B.yaw), Math.cos(B.yaw)], V = viewOf(L, I.name, { ship: { x: I.dock.x - I.x, z: I.dock.z - I.z }, tall: q.tall === '1' }), cp = Math.cos(V.pitch);
    PLACES.bench = { ...frame(V, { x: V.x + Math.sin(V.yaw) * cp * 30, y: V.y - Math.sin(V.pitch) * 30, z: V.z + Math.cos(V.yaw) * cp * 30 }), exact: true, me: B, sit: true };
    // and the bench itself, whoever sits on it looked in the face, the keepsake beside them
    const seat = benchOf(L);
    PLACES.seat = { ...frame({ x: seat.x + f[0] * 3.0 - f[1] * 1.5, y: seat.y + 1.7, z: seat.z + f[1] * 3.0 + f[0] * 1.5 }, { x: seat.x, y: seat.y + 0.7, z: seat.z }), me: B, sit: true };
    // the foot of the way up (a village's a little way along it, clear of the notice board), looking up it at the feature; and standing by the bench at its top, seen from behind
    const path = T.paving.find((P) => P.kind === 'path' || P.steps), F0 = L.way.foot || path?.pts[I.village ? 3 : 0], M0 = (T.style !== 'eastern' && T.feature) || B;
    if (F0) PLACES.foot = at({ x: F0.x, y: L.groundAt(F0.x, F0.z), z: F0.z }, Math.atan2(M0.x - F0.x, M0.z - F0.z), [5, 2.2, 6]);
    PLACES.top = { ...frame({ x: B.x - f[0] * 5 - f[1] * 3, y: B.y + 3.4, z: B.z - f[1] * 5 + f[0] * 3 }, { x: B.x + f[0] * 2, y: B.y + 0.8, z: B.z + f[1] * 2 }), me: { x: B.x + f[0] * 0.9, y: B.y, z: B.z + f[1] * 0.9, yaw: B.yaw } };
    // (where the top is the ground before its door, from in front of it)
    const [out, up, side] = T.style === 'northern' || T.style === 'eastern' ? [6, 2.4, -2.5] : [9, 3.2, 3];
    if (!L.way.foot) PLACES.top = { ...frame({ x: B.x + f[0] * out - f[1] * side, y: B.y + up, z: B.z + f[1] * out + f[0] * side }, { x: B.x - f[0] * 2, y: B.y + 2.2, z: B.z - f[1] * 2 }), me: PLACES.top.me };
    if (T.pond) {
      // (from its side down the hill, over the ice)
      const D = T.at(0, 0), dx = D.x - T.at(0, 10).x, dz = D.z - T.at(0, 10).z, l = Math.hypot(dx, dz), y = L.groundAt(T.pond.x, T.pond.z);
      PLACES.pond = { ...frame({ x: T.pond.x + (dx / l) * 8, y: y + 3.6, z: T.pond.z + (dz / l) * 8 }, { x: T.pond.x, y: y + 0.3, z: T.pond.z }), me: null };
    }
    // as the game's own camera frames somebody standing at `me`
    const seen = (me) => { const C = new FollowCamera(new THREE.PerspectiveCamera(60, q.tall === '1' ? 0.46 : 1.6, 0.22, 500), L), ctl = new CharacterController(L, ASHORE); ctl.teleport(me.x, me.y + 0.05, me.z, me.yaw); C.snap(ctl, me.yaw); for (let i = 0; i < 90; i++) { ctl.update(1 / 30, { wishX: 0, wishZ: 0, run: false }); C.update(1 / 30, ctl, { dx: 0, dy: 0, zoom: 0 }, false); } const p = C.camera.position, v = C.camera.getWorldDirection(new THREE.Vector3()); return { ...frame(p, { x: p.x + v.x * 10, y: p.y + v.y * 10, z: p.z + v.z * 10 }), exact: true, me }; };
    // the bull ring: coming up the path to its two stairs, before its open gate, coming out of the passage onto the sand, and in the middle of it looking back at the gate
    if (L.way.ring) {
      const R = L.way.ring, c = Math.cos(R.yaw), sn = Math.sin(R.yaw), put = (lx, lz, yaw) => { const x = R.x + lx * c + lz * sn, z = R.z - lx * sn + lz * c; return { x, y: surfaceAt(L, x, z, R.y + 0.3), z, yaw: R.yaw + yaw }; };
      const path = T.paving.find((P) => P.kind === 'path' && !P.steps).pts, p = path[Math.floor(path.length * 0.4)], e = path[path.length - 1];
      PLACES.path = () => seen({ x: p.x, y: L.groundAt(p.x, p.z), z: p.z, yaw: Math.atan2(e.x - p.x, e.z - p.z) });
      PLACES.gate = () => seen({ ...R.gate, yaw: R.yaw + Math.PI });
      PLACES.ring = () => seen(put(0, R.r - 0.6, Math.PI));
      PLACES.sand = () => seen(put(0, -R.r + 1.6, 0));
    }
    // the way in at the foot of a building you go up inside, and each of its floors as the game's own camera frames it (`storey0` to `storey4`, `gallery`)
    if (L.inside) {
      const F = L.inside.frame, [x, z] = [F.x + Math.sin(F.yaw) * 9, F.z + Math.cos(F.yaw) * 9];
      PLACES.door = { ...frame({ x, y: F.floor + 3.4, z }, { x: F.x, y: F.floor + 2, z: F.z }), me: null };
      const put = (lx, lz, y, yaw) => ({ x: F.x + lx * Math.cos(F.yaw) + lz * Math.sin(F.yaw), y: F.floor + y, z: F.z - lx * Math.sin(F.yaw) + lz * Math.cos(F.yaw), yaw: F.yaw + yaw });
      L.inside.storeys.forEach((K, i) => { PLACES[`storey${i}`] = () => seen(put(K.in - 0.5, 0.9, K.y, -Math.PI / 2)); });
      PLACES.gallery = () => seen({ x: B.x, y: B.y, z: B.z, yaw: B.yaw });
    }
    // the hot springs from the way up past them, and somebody up to their ankles in one
    if (L.way.pools) {
      const Q = L.way.pools[0], c = Math.cos(Q.yaw), sn = Math.sin(Q.yaw), put = (lx, lz) => ({ x: Q.x + lx * c + lz * sn, z: Q.z - lx * sn + lz * c }), a = put(9, 11), b = put(0.6, -0.4);
      PLACES.springs = { ...frame({ x: a.x, y: Q.y + 5, z: a.z }, { x: Q.x, y: Q.y + 0.6, z: Q.z }), me: null };
      const e = put(3.4, 6.5), y = surfaceAt(L, b.x, b.z, Q.y + 0.6);
      PLACES.spur = { ...frame({ x: e.x, y: y + 3, z: e.z }, { x: b.x, y: y + 0.8, z: b.z }), me: { ...b, y, yaw: Q.yaw + 0.5 } };
    }
    // the paving underfoot where the main street meets the quay: flagstones, the coping, cobbles and kerbs
    const m = main.pts[0], g = L.groundAt(m.x, m.z), ux = -m.pz, uz = m.px;   // (up the street)
    PLACES.paving = { ...frame({ x: m.x - ux * 3.2 + m.px * 1.6, y: g + 3.2, z: m.z - uz * 3.2 + m.pz * 1.6 }, { x: m.x + ux * 1.0, y: g, z: m.z + uz * 1.0 }), me: null };
  }
  // ---- its people
  const walk = near?.level || L, folk = L && PEOPLE[I.name] && q.folk !== '0' ? placePeople(walk, I.name, guestsAt({ grandma: !!L.town.cottage, sable: true, ...livesAt(I.name) })) : null;
  let crowd = null, art = null, met = null, looked = q.light === 'night';
  if (folk) {
    warnings.push(...folk.errors);
    crowd = new Crowd(walk, folk.people);
    art = new TownFolk(crowd.list, { low });
    root.add(art.group);
    if (q.meet) {
      met = crowd.list.find((P) => P.id === q.meet) || null;
      if (!met) warnings.push(`meet=${q.meet} is nobody in ${I.name} (${crowd.list.map((P) => P.id).join(', ')})`);
    }
  }
  // (met: their face, from as near as you'd stand to talk)
  const facing = () => {
    const N = met.now;
    // (two who talk to each other are looked at from the side: the other would be in the way)
    const facing = crowd.list.some((P) => P !== met && P.now.out && Math.hypot(P.now.x - N.x - Math.sin(N.yaw) * 1.3, P.now.z - N.z - Math.cos(N.yaw) * 1.3) < 0.7);
    const a = N.yaw + ((q.turn != null && q.turn !== '' ? +q.turn || 0 : facing ? -60 : 0) * Math.PI) / 180, s = met.look.size || 1, tall = N.window || met.fixed ? 1.35 : 0.98 * s;
    return { ...frame({ x: N.x + Math.sin(a) * 2.7, y: N.y + tall + 0.45, z: N.z + Math.cos(a) * 2.7 }, { x: N.x, y: N.y + tall, z: N.z }), me: null };
  };

  if (boat) boat.animate(0.02, 0, { angle: 0, strength: 0.5 }, 1, q.light === 'night' ? 1 : 0, values);

  let at = q.at || 'pier';
  if (!PLACES[at]) { warnings.push(`at=${at} is not a place in ${I.name} (${Object.keys(PLACES).join(', ')})`); at = 'pier'; }
  const spot = met ? facing() : typeof PLACES[at] === 'function' ? PLACES[at]() : PLACES[at];
  if (spot?.me && q.who !== '0') {
    stand = standAt(spot.me, spot.sit);
    root.add(stand.root);
  }
  if (spot?.me && near?.inside) near.inside.update(spot.me, true, q.light === 'night' ? 1 : 0);   // (up inside a building: cut open, as the game has it)
  const eye = () => ({ x: spot.x + Math.sin(spot.yaw) * 3, y: spot.y + 1, z: spot.z + Math.cos(spot.yaw) * 3 }), me = met || !spot?.me ? { x: 0, y: -99, z: 0 } : spot.me;
  if (art) { crowd.settle(q.light === 'night' ? 1 : 0, me); if (met) Object.assign(spot, facing()); art.update(eye(), 0, walk.groundAt); }
  const C = near && { calls: near.cost.calls + (art?.cost.calls || 0), triangles: near.cost.triangles + (art?.cost.triangles || 0) }, B = low ? NEAR_BUDGET.low : NEAR_BUDGET;
  return {
    group: root, ground: 'sea', warnings, spot, level: L, near, crowd, art,
    note: `${I.name}, ${met ? `meeting the ${met.id}` : at}${C ? `: on foot by count ${C.calls} draws, ${Math.round(C.triangles)} triangles (budget ${B.calls}, ${B.triangles}${low ? ', Low' : ''})` : ''}`,
    update(dt, t, env) { S.animate(t, env.night, null, { dayT: env.dayT, wind: env.wind, dim: env.dim ?? 1 });
      if (boat) { boat.wakeMat.uniforms.uLight.value.copy(env.light); boat.animate(dt || 0, t, { angle: 0, strength: 0.5 }, 1, env.night, values); }
      if (!art) return;
      // (settled at the picture's own hour; then they go about their day, but whoever is being looked at stays put)
      if (looked !== env.night > 0.5) { looked = env.night > 0.5; crowd.settle(env.night, me); if (met) Object.assign(spot, facing()); }
      if (met) { met.held = 0; if (met.route) met.wait = 9; }
      crowd.update(dt || 0, me, env.night, () => false);
      art.update(eye(), t, walk.groundAt);
    },
    dispose() { art?.dispose(); near?.dispose(); boat?.dispose(); stand?.dispose(); for (const [F, r] of [...S.built]) S.destroy(F, r); },
  };
}

/**
 * New Saltmarsh on foot (Phase 26.2): the camp on Saffron Reach once the mountain has woken, as the streamer builds it, with its near
 * kit (ashore/camp-art.js), at look `grown` (0-3). Each place is seen as the game's own camera frames somebody standing there, but for
 * the tower and the frames, looked at from a little way off. The bench has its parcel once the bell hangs (`took=1`: gone).
 */
function campView(q, stage, worldOf) {
  const warnings = [], W = worldOf(), A = W.islands[ERUPTION.from], I = W.islands[ERUPTION.to], low = q.low === '1', root = new THREE.Group(), holder = new THREE.Group();
  const grown = ['0', '1', '2', '3'].includes(q.grown ?? '0') ? Number(q.grown ?? 0) : (warnings.push(`grown=${q.grown} is not 0-3`), 0);
  W.applyEruption(true, NAMES);
  W.growTown(grown);
  A.mountain = false;
  holder.position.set(-I.x, 0, -I.z);
  root.add(holder);
  stage.add(root);
  const S = new IslandStreamer(holder, W, low ? 'low' : 'high');
  S.build(I);
  const rec = S.built.get(I), sea = S.anims.find((X) => X.town).town;
  for (const o of rec.lod.outline) o.visible = true;
  for (const o of rec.lod.detail) o.visible = true;
  for (const o of rec.lod.far) o.visible = false;
  const bare = buildCampLevel(I, { stage: grown, ground: drawnHeight(I) }), near = buildCampNear({ level: bare, sea, low, parcel: grown === 3 && q.took !== '1' ? topOf(I.name).wrap || '#8fa9a0' : null }), L = near.level;
  root.add(near.group);
  near.show(true);

  const C = bare.town.layout, F = C.frame, B = L.way.bench, f = [Math.sin(B.yaw), Math.cos(B.yaw)], tall = q.tall === '1';
  const on = (x, z, y = Infinity) => ({ x, z, y: surfaceAt(L, x, z, Math.min(y, L.groundAt(x, z) + 0.3)) }), sd = (s, d) => { const p = F.at(s, d); return on(p.x, p.z); }, to = (p, t) => Math.atan2(t.x - p.x, t.z - p.z);
  const seen = (me) => () => {
    const cam = new FollowCamera(new THREE.PerspectiveCamera(60, tall ? 0.46 : 1.6, 0.22, 500), L), ctl = new CharacterController(L, ASHORE);
    ctl.teleport(me.x, me.y + 0.05, me.z, me.yaw);
    cam.snap(ctl, me.yaw);
    for (let i = 0; i < 90; i++) { ctl.update(1 / 30, { wishX: 0, wishZ: 0, run: false }); cam.update(1 / 30, ctl, { dx: 0, dy: 0, zoom: 0 }, false); }
    const p = cam.camera.position, v = cam.camera.getWorldDirection(new THREE.Vector3());
    return { ...frame(p, { x: p.x + v.x * 10, y: p.y + v.y * 10, z: p.z + v.z * 10 }), exact: true, me: { ...me, y: ctl.pos.y } };
  };
  // (from `back` m before piece P, `aside` of its front, `up` over the ground there)
  const off = (P, back, aside, up, look = 1.2) => { const x = P.x + Math.sin(P.yaw) * back + Math.cos(P.yaw) * aside, z = P.z + Math.cos(P.yaw) * back - Math.sin(P.yaw) * aside; return { ...frame({ x, y: L.groundAt(x, z) + up, z }, { x: P.x, y: L.groundAt(P.x, P.z) + look, z: P.z }), me: null }; };
  const facing = (P, t) => seen({ ...P, yaw: to(P, t) }), frameLot = C.lots.find((P) => P.state === 'frame'), house = C.lots.find((P) => P.state === 'house' && !L.places.some((Q) => Q.lot === P)) || C.lots.find((P) => P.state === 'house');
  const cord = near.near.cords[0], wash = cord && { x: (cord.a[0] + cord.b[0]) / 2, z: (cord.a[2] + cord.b[2]) / 2 }, stood = L.way.foot, stair = L.way.treads?.[Math.floor(L.way.treads.length * 0.42)];
  const V = viewOf(L, TOPS[I.name] ? I.name : 'Port Haven', { ship: { x: I.dock.x - I.x, z: I.dock.z - I.z }, tall }), cp = Math.cos(V.pitch), seat = benchOf(L);   // (a tower's view, until the camp has one of its own)
  const PLACES = {
    pier: seen({ ...sd(0, -4), y: L.spawn.y, yaw: L.spawn.yaw }), ...Object.fromEntries(L.places.map((Q) => [Q.id, seen(Q)])),
    beach: facing(sd(11.3, 12.2), sd(27, 16)), fire: facing(sd(31.4, 16.2), C.fires[0]), west: facing(sd(-10, 14.9), sd(-30, 16)), row: facing(sd(33.4, 23), sd(38, 34)),
    ...(wash && { washing: { ...off({ ...wash, yaw: F.sea }, 7, 3, 2.2, 2), me: null } }),
    ...(frameLot && { frame: off(frameLot, 8, 3.5, 3.2, 2.4), beds: facing(sd(80.8, 29), sd(72, 38)) }), ...(house && { house: off(house, 6.5, house.hand * 4, 3, 2.2) }),
    tower: { ...off(C.tower, 20, -7, 3.5, grown > 1 ? 8 : 3.5), me: null }, foot: facing(on(stood.x, stood.z), grown ? L.way.treads[4] : B),
    ...(stair && { stair: seen({ ...stair, yaw: to(stair, L.way.treads[Math.floor(L.way.treads.length * 0.42) + 3]) }) }),
    top: seen({ x: B.x + (grown ? 0 : f[0] * 0.8), y: B.y, z: B.z + (grown ? 0 : f[1] * 0.8), yaw: B.yaw + (grown ? 1.2 : Math.PI) }),
    bench: { ...frame(V, { x: V.x + Math.sin(V.yaw) * cp * 30, y: V.y - Math.sin(V.pitch) * 30, z: V.z + Math.cos(V.yaw) * cp * 30 }), exact: true, me: B, sit: true },
    seat: { ...frame({ x: seat.x + f[0] * 3 - f[1] * 1.5, y: seat.y + 1.7, z: seat.z + f[1] * 3 + f[0] * 1.5 }, { x: seat.x, y: seat.y + 0.7, z: seat.z }), me: B, sit: true },
  };
  let at = q.at || 'pier';
  if (!PLACES[at]) { warnings.push(CAMP_PLACES.includes(at) ? `there is no ${at} in New Saltmarsh at grown=${grown}` : `at=${at} is not a place in New Saltmarsh (${CAMP_PLACES.join(', ')})`); at = 'pier'; }
  const spot = typeof PLACES[at] === 'function' ? PLACES[at]() : PLACES[at], ship = q.ship != null || at === 'bench' ? shipAt(root, I, q.ship) : null;
  const stand = spot.me && q.who !== '0' ? standAt(spot.me, spot.sit) : null, budget = low ? NEAR_BUDGET.low : NEAR_BUDGET;
  if (stand) root.add(stand.root);
  if (ship) ship.boat.animate(0.02, 0, { angle: 0, strength: 0.5 }, 1, q.light === 'night' ? 1 : 0, ship.values);
  return {
    group: root, ground: 'sea', warnings, spot, level: L, near,
    note: `New Saltmarsh, look ${grown}, ${at}: on foot by count ${near.cost.calls} draws, ${Math.round(near.cost.triangles)} triangles (budget ${budget.calls}, ${budget.triangles}${low ? ', Low' : ''}, its people not in it), ${Math.round(sea.cost.triangles)} of them the sea's camp`,
    update(dt, t, env) {
      S.animate(t, env.night, null, { dayT: env.dayT, wind: env.wind, dim: env.dim ?? 1 });
      if (ship) { ship.boat.wakeMat.uniforms.uLight.value.copy(env.light); ship.boat.animate(dt || 0, t, { angle: 0, strength: 0.5 }, 1, env.night, ship.values); }
    },
    dispose() { near.dispose(); ship?.boat.dispose(); stand?.dispose(); for (const [K, r] of [...S.built]) S.destroy(K, r); W.applyEruption(false); W.growTown(0); A.mountain = true; },
  };
}
