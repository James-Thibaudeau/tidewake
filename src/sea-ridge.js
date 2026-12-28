// The ridge walk's mark at sea (docs/feature-plan.md, "After the walk"): a
// small white radar dome on Spindle Highlands' peak, the ball on its tower as
// the level draws it on Pico do Areeiro (ashore/ridge-art.js), drawn larger so
// it reads from the deck. People who know will spot it; to anyone else it's
// just something odd on a hill.
//
// It is built with the island but shown only once the walk has been reported
// (sightings.js `revealed`): the game says so through the streamer's `env`
// every frame (`env.ridge`), so handing in the report needs no rebuild.
// Authored in island space, on the island's peak (I.landmarkAt, world.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { part, propMaterial, thinOutline } from './props.js';
import { C, MADE } from './ashore/ridge-art.js';
import { dress } from './dress.js';
import { madeOf } from './render/surface-geo.js';
import { TAU } from './util.js';

/** The ball and its tower (m): the level's station, half as large again. */
export const RIDGE_SEA = { ball: 3.4, tower: 2.6, high: 4.6 };
const S = RIDGE_SEA;

/** The station at (x, z) in island space; `ground(x, z)` is the island as drawn, so its foot goes into the hilltop. */
export function buildRidgeDome(x, z, ground) {
  // (the peak is a point: the tower stands on the lowest of the ground round its foot, and runs down into the rest)
  let y = Infinity;
  for (let k = 0; k < 8; k++) y = Math.min(y, ground(x + Math.cos((k / 8) * TAU) * S.tower, z + Math.sin((k / 8) * TAU) * S.tower));
  const skirt = ground(x, z) - y + 1;
  const parts = [
    part(new THREE.CylinderGeometry(S.tower, S.tower * 1.08, S.high + skirt, 20), C.white, { y: (S.high - skirt) / 2, c2: C.whiteShade, split: 0.25, soft: 0.25 }),
    part(new THREE.CylinderGeometry(S.tower * 1.03, S.tower * 1.03, 0.5, 20), C.grey, { y: S.high - 0.8 }),
    part(new THREE.CylinderGeometry(S.tower + 0.8, S.tower + 0.7, 0.16, 20), C.grey, { y: S.high + 0.08 }),
    part(new THREE.TorusGeometry(S.tower + 0.72, 0.05, 5, 24).rotateX(Math.PI / 2), C.iron, { y: S.high + 1.1 }),
  ];
  for (let j = 0; j < 12; j++) { const a = (j / 12) * TAU; parts.push(part(new THREE.BoxGeometry(0.08, 1, 0.08), C.iron, { x: Math.cos(a) * (S.tower + 0.72), y: S.high + 0.6, z: Math.sin(a) * (S.tower + 0.72) })); }
  // the ball: a geodesic sphere, every other panel a shade darker, so its seams show from the deck
  const ball = new THREE.IcosahedronGeometry(S.ball, 2), n = ball.attributes.position.count, tones = new Float32Array(n * 3), w = new THREE.Color(C.white), sh = new THREE.Color(C.panel);
  for (let f = 0; f < n / 3; f++) { const cc = (f + Math.floor(f / 4)) % 2 ? sh : w; for (let v = 0; v < 3; v++) tones.set([cc.r, cc.g, cc.b], (f * 3 + v) * 3); }
  ball.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  ball.deleteAttribute('uv');
  ball.computeVertexNormals();
  ball.translate(0, S.high + S.ball * 0.82, 0);
  parts.push(madeOf(ball, 'plain'));
  const geo = mergeGeometries(dress(parts, MADE));
  for (const p of parts) p.dispose();
  geo.computeBoundingSphere();
  const group = new THREE.Group();
  group.name = 'sea:ridge-dome';
  const mesh = new THREE.Mesh(geo, propMaterial), ink = new THREE.Mesh(geo, thinOutline);
  ink.userData.lod = 'outline';
  group.add(mesh, ink);
  group.position.set(x, y, z);
  group.visible = false;
  return {
    group,
    /** Shown once the walk is reported: `env.ridge`, from game.js. */
    update(time, night, boat, env) { group.visible = !!env?.ridge; },
    dispose() { geo.dispose(); },
  };
}
