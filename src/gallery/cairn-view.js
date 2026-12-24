// The gallery's look at his last cairn (Phase 24.5: where it stands is ashore/far-cairn.js, its look
// ashore/far-cairn-art.js). On its own, on the floor: `lift=0..1` is how far the top stone is up off the page,
// `explorer=1` stands the explorer at it as you do to lift the stone. `at` is on the real island that has it:
// ashore, `stand` (from where you stop to look at it), `page` (over the stone), `beach` (from further back, with
// the landing); at sea, `sea` (close), `sail` (from the deck, on the way in) and `island` (the whole of it).
// `from` turns where you landed, in degrees. The sheets are `cairn` and `cairn-places`.
import * as THREE from 'three';
import { FAR } from '../config.js';
import { World, IslandStreamer } from '../world.js';
import { initProps } from '../props.js';
import { generateLevel } from '../ashore/levelgen.js';
import { buildFarCairn } from '../ashore/far-cairn-art.js';
import { CAIRN, CAIRN_AT_SEA, LIFTED, PAGE_Y, handsAt } from '../ashore/far-cairn.js';
import { shoalOf } from '../ashore/shapes.js';
import { Explorer } from '../explorer.js';
import { profileFrom } from './subjects.js';

const ASHORE_AT = ['stand', 'page', 'beach'], SEA_AT = ['sea', 'sail', 'island'];
export const CAIRN_PLACES = [...ASHORE_AT, ...SEA_AT];
export const CAIRN_PARAMS = ['at', 'lift', 'explorer', 'from'];
let farWorld = null;

/** The explorer at the cairn: hands on the top stone while it is up, else standing. */
function visitor(to, x, y, z, yaw, lift, warnings) {
  const ex = new Explorer(profileFrom({}, warnings));
  ex.setPose('ground');
  ex.root.position.set(x, y, z);
  ex.root.rotation.y = yaw;
  to.add(ex.root);
  const push = lift > 0 ? { b: { hands: handsAt(lift) } } : null;
  return { update: (dt, t) => ex.update(dt, t, { footSpeed: 0, grounded: true, vy: 0, turn: 0, lookRel: 0, windRel: Math.PI, windStrength: 0.3, push }), dispose: () => ex.dispose() };
}

/** The cairn alone on the floor. */
function alone(lift, q, stage, warnings) {
  const group = new THREE.Group(), A = buildFarCairn();
  stage.add(group);
  group.add(A.group);
  A.lift(lift);
  const ex = q.explorer === '1' ? visitor(group, 0, 0, LIFTED.stand, Math.PI, lift, warnings) : null;
  return {
    group, ground: 'floor', warnings, note: `cairn${lift ? `, stone up ${lift}` : ''}`,
    spot: { x: 0.3, y: CAIRN.tall * 0.47, z: 0, span: CAIRN.tall + 1.2, yaw: 0.45, pitch: 0.16 },
    update(dt, t) { A.update(dt, t); ex?.update(dt, t); },
    dispose() { A.dispose(); ex?.dispose(); },
  };
}

export function cairnView(q, stage) {
  const warnings = [], lift = Math.min(1, Math.max(0, Number(q.lift) || 0));
  if (q.at && !CAIRN_PLACES.includes(q.at)) warnings.push(`at=${q.at} is not a place to see the cairn from (${CAIRN_PLACES.join(', ')})`);
  if (!CAIRN_PLACES.includes(q.at)) return alone(lift, q, stage, warnings);
  initProps();
  farWorld ||= new World(FAR.seed, 'far');
  const I = farWorld.cairn, W = FAR.wayIn, inward = Math.atan2(W.x - I.x, W.z - I.z);
  if (SEA_AT.includes(q.at)) {
    const root = new THREE.Group(), holder = new THREE.Group(), S = new IslandStreamer(holder, farWorld, 'high');
    holder.position.set(-I.x, 0, -I.z);
    root.add(holder);
    stage.add(root);
    S.build(I);
    const C = I.cairnAt, tall = CAIRN.tall * CAIRN_AT_SEA;
    const spots = {
      sea: { x: C.x, y: C.y + tall * 0.45, z: C.z, span: tall * 2.6, yaw: C.rot + 0.35, pitch: 0.12 },
      sail: { x: C.x, y: 9, z: C.z, span: 150, yaw: inward, pitch: 0.05 },
      island: { x: 0, y: I.peak * 0.35, z: 0, span: I.r * 2.4, yaw: inward, pitch: 0.1 },
    };
    return {
      group: root, ground: 'sea', warnings, spot: spots[q.at], note: `the cairn's island, ${q.at}`, shore: { world: farWorld, x: I.x, z: I.z },
      update(dt, t, e) { S.animate(t, e.night, null, {}); },
      dispose() { for (const [F, rec] of [...S.built]) S.destroy(F, rec); },
    };
  }
  const lv = generateLevel(I, { quality: 'high', landingAngle: Math.atan2(W.z - I.z, W.x - I.x) + ((Number(q.from) || 0) * Math.PI) / 180 });
  stage.add(lv.group);
  const C = lv.hisCairn, yaw = Math.atan2(C.stand.x - C.x, C.stand.z - C.z);
  C.art.lift(lift, yaw - C.rot);
  const ex0 = { x: C.x + Math.sin(yaw) * LIFTED.stand, z: C.z + Math.cos(yaw) * LIFTED.stand };
  const ex = q.explorer === '1' ? visitor(lv.group, ex0.x, lv.groundAt(ex0.x, ex0.z), ex0.z, yaw + Math.PI, lift, warnings) : null;
  const spots = {
    stand: { x: C.x, y: C.y + CAIRN.tall * 0.42, z: C.z, span: CAIRN.tall + 2.5, yaw: yaw + 0.5, pitch: 0.16 },
    page: { x: C.x, y: C.y + PAGE_Y, z: C.z, span: 2.2, yaw: yaw + 0.4, pitch: 0.5 },
    beach: { x: C.x, y: C.y + 2, z: C.z, span: 22, yaw: yaw + 0.25, pitch: 0.2 },
  };
  return {
    group: lv.group, ground: 'sea', warnings, shoal: shoalOf(lv), calm: lv.calm, spot: spots[q.at], note: `the cairn ashore, ${q.at}`,
    update(dt, t, env) { lv.update?.(dt, t, { night: env.night }); ex?.update(dt, t); },
    dispose() { ex?.dispose(); lv.dispose(); },
  };
}
