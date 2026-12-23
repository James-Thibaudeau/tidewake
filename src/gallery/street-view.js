// The gallery's `street` subject (Phase 22.3): a port's town on foot, as the game's own world and
// streamer build it at sea, with the near kit (ashore/town-art.js) on top and its ground
// textured, seen from where you would stand: an explorer at each place, looking at its door; up
// the main street; on the square; under the washing in a lane; the view from the bench at the
// top of the way up. `port` picks the town (one whose style has a near kit),
// `at` the place, `low=1` the Low town (a phone's), `who=0` no explorer. Its people are in it (22.4), as
// the hour has them, with Sable, Grandma and whoever has come home there (his crew, the castaways): `folk=0` leaves them out, and `meet=<id>` (shipwright,
// paint, chandler, board, tailor, grandma, sable, or a townsperson's id in town-people.js) looks one in
// the face, `turn` degrees round them. The note gives the town on foot by count (draws and triangles)
// against NEAR_BUDGET, people and all.
import * as THREE from 'three';
import { Explorer } from '../explorer.js';
import { DEFAULT_PROFILE } from '../cosmetics.js';
import { initProps, propMaterial, thinOutline } from '../props.js';
import { IslandStreamer } from '../world.js';
import { drawnHeight } from '../island-forms.js';
import { PORTS } from '../town-styles.js';
import { laidTop } from '../town-shapes.js';
import { NEAR_BUDGET, NEAR_KITS } from '../town-near.js';
import { buildTownLevel } from '../ashore/town-level.js';
import { buildTownNear } from '../ashore/town-art.js';
import { wayGeometry } from '../ashore/town.js';
import { inPlan, spanOf } from '../ashore/town-ways.js';
import { PEOPLE, guestsAt, castawaysHome, placePeople } from '../town-people.js';
import { CREW, homePort } from '../crew-rules.js';
import { Crowd } from '../ashore/town-crowd.js';
import { TownFolk } from '../ashore/town-folk-art.js';

/** Where `at` can stand: the pier, the quay, each place, the main street, the square, a lane, the bench, the paving underfoot, the foot of the way up, its top, a frozen pond. */
export const STREET_PLACES = ['pier', 'quay', 'shipwright', 'paint', 'chandler', 'board', 'tailor', 'grandma', 'main', 'square', 'lane', 'bench', 'paving', 'foot', 'top', 'pond'];
const NEAR_PORTS = Object.keys(PORTS).filter((k) => PORTS[k].ready && NEAR_KITS[PORTS[k].style]);
/** Everybody `meet` can look at: a town's keepers, Grandma, Sable and its townsfolk. */
export const streetPeople = (port = 'Port Haven') => (PEOPLE[port] ? [...Object.keys(PEOPLE[port].keepers), 'grandma', 'sable', ...PEOPLE[port].folk.map((F) => F.id)] : []);
export const STREET_PARAMS = ['port', 'at', 'low', 'who', 'folk', 'meet', 'turn'];
export const streetControls = (port) => [['port', NEAR_PORTS], ['at', STREET_PLACES], ['meet', streetPeople(port)], ['low', ['1']], ['who', ['0']], ['folk', ['0']]];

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

/** Whoever could have come home to port I by now: his crew who live there, and its castaways. */
const homeAt = (W, I) => ({ crew: CREW.filter((M) => homePort(W, M) === I), castaways: castawaysHome(I.name, { next: 99 }) });

export function streetView(q, stage, worldOf) {
  initProps();
  const warnings = [], W = worldOf(), name = q.port || 'Port Haven';
  let I = W.ports.find((K) => K.name.toLowerCase() === name.toLowerCase());
  if (!I) { warnings.push(`port=${name} is not a port (${W.ports.map((K) => K.name).join(', ')})`); I = W.home; }
  if (!NEAR_PORTS.includes(I.name)) { warnings.push(`${I.name} has no near kit yet (${NEAR_PORTS.join(', ')}): its town is drawn as from the sea`); }
  const root = new THREE.Group(), holder = new THREE.Group();
  holder.position.set(-I.x, 0, -I.z);
  root.add(holder);
  stage.add(root);
  const low = q.low === '1', S = new IslandStreamer(holder, W, low ? 'low' : 'high');
  S.build(I);
  const rec = S.built.get(I), A = S.anims.find((X) => X.town), sea = A?.town;
  for (const o of rec.lod.outline) o.visible = true;
  for (const o of rec.lod.detail) o.visible = true;
  for (const o of rec.lod.far) o.visible = false;
  const L = A ? buildTownLevel(I, { ground: drawnHeight(I), paved: laidTop(sea.mesh.ground), layout: A.layout }) : null;
  const near = L ? buildTownNear({ level: L, sea, low }) : null;
  if (near) { root.add(near.group); near.show(true); }   // (the level is in the island's own space, as the explorer is)

  // (what the sea never drew: the way up, its rails and its bench)
  const way = L && wayGeometry(L.way, L.town);
  if (way) root.add(new THREE.Mesh(way, propMaterial), new THREE.Mesh(way, thinOutline));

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
    const corners = [[0, 0.8], [0.6, 0.7], [-0.6, 0.7], [0.8, 0], [-0.8, 0], [0.6, -0.7], [-0.6, -0.7]].map(([u, v]) => onSq([u * sq.hw, v * sq.hd]));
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
    // the view from the bench at the top of the way up, out over the harbour
    const B = L.way.bench, f = [Math.sin(B.yaw), Math.cos(B.yaw)], eye = { x: B.x - f[0] * 0.3, y: B.y + 1.25, z: B.z - f[1] * 0.3 };
    PLACES.bench = { ...frame(eye, { x: eye.x + f[0] * 30, y: eye.y - 7, z: eye.z + f[1] * 30 }), me: null };
    // the foot of the way up, looking up it at the feature; and standing by the bench at its top, seen from behind
    const path = T.paving.find((P) => P.kind === 'path' || P.steps), F0 = L.way.foot || path?.pts[0], M0 = T.feature;
    if (F0) PLACES.foot = at({ x: F0.x, y: L.groundAt(F0.x, F0.z), z: F0.z }, Math.atan2(M0.x - F0.x, M0.z - F0.z), [5, 2.2, 6]);
    PLACES.top = { ...frame({ x: B.x - f[0] * 5 - f[1] * 3, y: B.y + 3.4, z: B.z - f[1] * 5 + f[0] * 3 }, { x: B.x + f[0] * 2, y: B.y + 0.8, z: B.z + f[1] * 2 }), me: { x: B.x + f[0] * 0.9, y: B.y, z: B.z + f[1] * 0.9, yaw: B.yaw } };
    // (where the top is the ground before its door, from in front of it)
    const [out, up, side] = T.style === 'northern' ? [6, 2.4, -2.5] : [9, 3.2, 3];
    if (!L.way.foot) PLACES.top = { ...frame({ x: B.x + f[0] * out - f[1] * side, y: B.y + up, z: B.z + f[1] * out + f[0] * side }, { x: B.x - f[0] * 2, y: B.y + 2.2, z: B.z - f[1] * 2 }), me: PLACES.top.me };
    if (T.pond) {
      // (from its side down the hill, over the ice)
      const D = T.at(0, 0), dx = D.x - T.at(0, 10).x, dz = D.z - T.at(0, 10).z, l = Math.hypot(dx, dz), y = L.groundAt(T.pond.x, T.pond.z);
      PLACES.pond = { ...frame({ x: T.pond.x + (dx / l) * 8, y: y + 3.6, z: T.pond.z + (dz / l) * 8 }, { x: T.pond.x, y: y + 0.3, z: T.pond.z }), me: null };
    }
    // the paving underfoot where the main street meets the quay: flagstones, the coping, cobbles and kerbs
    const m = main.pts[0], g = L.groundAt(m.x, m.z), ux = -m.pz, uz = m.px;   // (up the street)
    PLACES.paving = { ...frame({ x: m.x - ux * 3.2 + m.px * 1.6, y: g + 3.2, z: m.z - uz * 3.2 + m.pz * 1.6 }, { x: m.x + ux * 1.0, y: g, z: m.z + uz * 1.0 }), me: null };
  }
  // ---- its people
  const walk = near?.level || L, folk = L && PEOPLE[I.name] && q.folk !== '0' ? placePeople(walk, I.name, guestsAt({ grandma: !!L.town.cottage, sable: true, ...homeAt(W, I) })) : null;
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
    const a = N.yaw + ((q.turn != null && q.turn !== '' ? +q.turn || 0 : facing ? -60 : 0) * Math.PI) / 180, s = met.look.size || 1, tall = N.window ? 1.35 : 0.98 * s;
    return { ...frame({ x: N.x + Math.sin(a) * 2.7, y: N.y + tall + 0.45, z: N.z + Math.cos(a) * 2.7 }, { x: N.x, y: N.y + tall, z: N.z }), me: null };
  };

  let at = q.at || 'pier';
  if (!PLACES[at]) { warnings.push(`at=${at} is not a place in ${I.name} (${Object.keys(PLACES).join(', ')})`); at = 'pier'; }
  const spot = met ? facing() : PLACES[at];
  if (spot?.me && q.who !== '0') {
    stand = new Explorer(DEFAULT_PROFILE);
    stand.setPose('ground');
    stand.root.position.set(spot.me.x, spot.me.y, spot.me.z);
    stand.root.rotation.y = spot.me.yaw;
    stand.update(1e-4, 0, { footSpeed: 0, grounded: true, vy: 0, turn: 0, lookRel: 0, windRel: Math.PI, windStrength: 0.3 });
    root.add(stand.root);
  }
  const eye = () => ({ x: spot.x + Math.sin(spot.yaw) * 3, y: spot.y + 1, z: spot.z + Math.cos(spot.yaw) * 3 }), me = met || !spot?.me ? { x: 0, y: -99, z: 0 } : spot.me;
  if (art) { crowd.settle(q.light === 'night' ? 1 : 0, me); if (met) Object.assign(spot, facing()); art.update(eye(), 0, walk.groundAt); }
  const C = near && { calls: near.cost.calls + (art?.cost.calls || 0), triangles: near.cost.triangles + (art?.cost.triangles || 0) }, B = low ? NEAR_BUDGET.low : NEAR_BUDGET;
  return {
    group: root, ground: 'sea', warnings, spot, level: L, near, crowd, art,
    note: `${I.name}, ${met ? `meeting the ${met.id}` : at}${C ? `: on foot by count ${C.calls} draws, ${Math.round(C.triangles)} triangles (budget ${B.calls}, ${B.triangles}${low ? ', Low' : ''})` : ''}`,
    update(dt, t, env) { S.animate(t, env.night, null, { dayT: env.dayT, wind: env.wind, dim: env.dim ?? 1 });
      if (!art) return;
      // (settled at the picture's own hour; then they go about their day, but whoever is being looked at stays put)
      if (looked !== env.night > 0.5) { looked = env.night > 0.5; crowd.settle(env.night, me); if (met) Object.assign(spot, facing()); }
      if (met) { met.held = 0; if (met.route) met.wait = 9; }
      crowd.update(dt || 0, me, env.night, () => false);
      art.update(eye(), t, walk.groundAt);
    },
    dispose() { art?.dispose(); near?.dispose(); way?.dispose(); stand?.dispose(); for (const [F, r] of [...S.built]) S.destroy(F, r); },
  };
}
