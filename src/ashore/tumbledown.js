// Tumbledown Key as a walkable level: a ruined temple in the jungle, hand-built
// (tumbledown-layout.js says where everything is, and is checked in Node;
// tumbledown-art.js draws the pieces). This file puts it together: the hill
// and the gully's ribbon, the ruin, the door the great boulder waits in, the
// fig over the gorge and the river's fall, the jungle (palms and bushes on
// the hilltop, which nobody reaches), and the stone that shuts the gate on
// the beach until the idol is lifted and the ground shakes.
//
// It is not a landmark: the island is an ordinary tropical one that ashore.js
// picks this level for by name (config.js, SECRET_ISLANDS). Its ladders,
// boulder, vines and run are drawn and run by ashore.js, as any level's are.
// Follows the level contract in shapes.js, plus `ladders` (ladders.js),
// `boulders` (boulders.js), `vines` (vines.js), `run` (run.js), `cue` (the
// score's: music-cues.js), `idol` (what the idol is, once out through the
// gate: run-play.js), `fallBack` (a lantern past the gorge offers the way
// back down: ashore.js) and
//   update(dt, t, { chase, play })   the gate's stone, which falls when a run begins
import * as THREE from 'three';
import { merge, propMaterial, thinOutline, PROPS } from '../props.js';
import { mulberry32, TAU } from '../util.js';
import { rowboatStakeParts } from './rowboat-art.js';
import { buildTumbledownLayout, tumbleGround, inland, TUMBLE, IDOL } from './tumbledown-layout.js';
import { ribbonGeometry, hillGeometry, blockParts, doorParts, treeParts, fallGeometry, gateStoneParts, detailParts, RUIN, BITS, FIG } from './tumbledown-art.js';
import { dress } from '../dress.js';
import { tumbleGroundMaterial, tumbleStoneMaterial, tumbleWaterMaterial } from './tumbledown-ground.js';

/** The jungle: palms, fruit trees and bushes on the hilltop, clear of the ruin and the gully. Returns its meshes. */
function buildJungle(L, group, quality) {
  const rng = mulberry32(1705), M = TUMBLE, buckets = {}, pts = L.gully.path.pts;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const clear = (x, z, r) => {
    if (inland(x, z) < M.sand + M.band + 1.5) return false;
    for (const b of L.blocks) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return false;
    if (x > L.gorge.x0 - 2 && z > L.gorge.z0 - r && z < L.gorge.z1 + r) return false;
    for (let n = 0; n < pts.length; n += 6) if (Math.hypot(pts[n].x - x, pts[n].z - z) < 9 + r) return false;
    return true;
  };
  const want = quality === 'low' ? 360 : 760;
  for (let n = 0, done = 0; n < 6000 && done < want; n++) {
    const x = M.cx + (rng() * 2 - 1) * M.hx, z = M.cz + (rng() * 2 - 1) * M.hz;
    const roll = rng(), type = roll < 0.36 ? 'palm' : roll < 0.45 ? 'fruitTree' : roll < 0.48 ? 'bigTree' : roll < 0.66 ? 'bush' : roll < 0.88 ? 'grassTuft' : 'flower';
    const s = type === 'palm' ? 1.5 + rng() * 1.1 : type === 'fruitTree' ? 1.5 + rng() * 0.7 : 1 + rng() * 0.9;
    if (!clear(x, z, type === 'bush' || type === 'flower' || type === 'grassTuft' ? 1 : type === 'bigTree' ? 6 : 3)) continue;
    q.setFromAxisAngle(up, rng() * TAU);
    m.compose(v.set(x, tumbleGround(x, z) - 0.15, z), q, sc.set(s, s * (0.9 + rng() * 0.25), s));
    (buckets[type] ||= []).push(m.clone());
    done++;
  }
  const made = [];
  for (const [type, mats] of Object.entries(buckets)) {
    if (!PROPS[type]) continue;
    for (const mat of [propMaterial, thinOutline]) {
      const mesh = new THREE.InstancedMesh(PROPS[type], mat, mats.length);
      mats.forEach((mm, i) => mesh.setMatrixAt(i, mm));
      mesh.computeBoundingSphere();
      mesh.name = 'tumbledown:' + type;
      group.add(mesh);
      made.push(mesh);
    }
  }
  return made;
}

/** Build the walkable Tumbledown Key for island I. opts: { quality }. */
export function buildTumbledownLevel(I, opts = {}) {
  const L = buildTumbledownLayout();
  const group = new THREE.Group();
  group.name = `ashore:${I?.name || 'tumbledown'}`;
  const own = [];
  // (the ruin's stone has its masonry drawn on it: tumbledown-ground.js)
  const stoneMat = tumbleStoneMaterial();
  own.push(stoneMat);
  const solid = (parts, name, parent = group, mat = propMaterial) => {
    const geo = merge(parts);
    for (const g of parts) g.dispose();
    own.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.castShadow = true; mesh.receiveShadow = true;
    parent.add(mesh, new THREE.Mesh(geo, thinOutline));
    return mesh;
  };
  // the ground
  const groundMat = tumbleGroundMaterial();
  const ribbon = new THREE.Mesh(ribbonGeometry(L), groundMat), hill = new THREE.Mesh(hillGeometry(L), groundMat);
  ribbon.name = 'tumbledown:gully'; hill.name = 'tumbledown:hill';
  ribbon.receiveShadow = hill.receiveShadow = true;
  group.add(hill, ribbon);
  own.push(ribbon.geometry, hill.geometry, groundMat);
  // the ruin, the fig, the rowboat's stake
  const stone = [];
  L.blocks.forEach((b, n) => stone.push(...blockParts(b, n)));
  solid(dress(stone, RUIN), 'tumbledown:ruin', group, stoneMat);
  solid(dress(detailParts(L), BITS), 'tumbledown:bits');
  solid([...dress(treeParts(L.tree), FIG), ...dress(rowboatStakeParts(L.rowboat), 'wood')], 'tumbledown:fig');
  // the door at the head of the court
  const D = L.gully.door, door = new THREE.Group();
  door.name = 'tumbledown:door';
  solid(dress(doorParts(), RUIN), 'tumbledown:doorway', door, stoneMat);
  door.position.set(D.x, D.y, D.z);
  door.rotation.y = D.yaw;
  group.add(door);
  // the river's fall
  // the river's fall: moving water, and spray rising where it lands
  const water = tumbleWaterMaterial(), F = fallGeometry(L.blocks.find((b) => b.id === 'head').top);
  const fall = new THREE.Mesh(F.geometry, water.material);
  fall.name = 'tumbledown:fall';
  group.add(fall);
  own.push(F.geometry, water.material);
  const puffGeo = new THREE.IcosahedronGeometry(1, 1), puffs = [];
  own.push(puffGeo);
  for (let k = 0; k < 7; k++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xf2fbff, transparent: true, opacity: 0, depthWrite: false });
    const puff = new THREE.Mesh(puffGeo, mat);
    puff.name = 'tumbledown:spray';
    puff.userData.noCast = true;
    group.add(puff);
    own.push(mat);
    puffs.push({ puff, mat, at: k / 7, x: (k % 3 - 1) * 0.9, z: ((k * 5) % 7 - 3) * 0.55, r: 0.7 + (k % 4) * 0.22 });
  }
  // the stone in the gate: it stands until a run begins, then tips out onto the sand
  const S = L.gateStone, slab = new THREE.Group();
  slab.name = 'tumbledown:gate-stone';
  solid(dress(gateStoneParts(S), RUIN), 'tumbledown:slab', slab, stoneMat);
  slab.position.set(S.x, S.y, S.z);
  slab.rotation.order = 'YXZ';
  slab.rotation.y = S.yaw;
  group.add(slab);
  let tip = 0, down = false;

  const jungle = buildJungle(L, group, opts.quality);

  return {
    group,
    cue: L.cue,
    idol: IDOL,
    colliders: L.colliders,
    groundAt: L.groundAt,
    groundTag: L.groundTag,
    waterY: L.waterY,
    bounds: L.bounds,
    shoal: L.shoal,
    spawn: L.spawn,
    exit: L.exit,
    rowboat: L.rowboat,
    checkpoints: L.checkpoints,
    coins: L.coins,
    caches: L.caches,
    chests: L.chests,
    summit: L.summit,
    vault: L.vault,
    fallBack: L.fallBack,
    ladders: L.ladders,
    boulders: L.boulders,
    vines: L.vines,
    run: L.run,
    /** `chase`: the run's state (run.js), or null. The stone falls as the idol is lifted and lies there until the run is put back. */
    update(dt, t, { chase, play } = {}) {
      water.uniforms.uTime.value = t;
      for (const p of puffs) {
        const k = (p.at + t * 0.42) % 1;
        p.puff.position.set(F.foot.x + p.x + k * 1.1, F.foot.y + 0.2 + k * 2.6, F.foot.z + p.z * (1 + k));
        p.puff.scale.setScalar(p.r * (0.5 + k * 1.3));
        p.mat.opacity = 0.5 * Math.sin(Math.PI * k) ** 1.5;
      }
      const want = !!chase && chase !== 'idle';
      if (want && !down) { down = true; play?.('boulderSeat'); }
      if (!want) down = false;
      // (it falls faster as it goes, and bounces once)
      tip = want ? Math.min(1, tip + dt * (0.5 + 2.6 * tip)) : 0;
      const k = tip * tip;
      slab.rotation.x = (Math.PI / 2) * (k < 0.92 ? k / 0.92 : 1 - 0.06 * Math.sin(((k - 0.92) / 0.08) * Math.PI));
    },
    dispose() {
      group.removeFromParent();
      for (const o of own) o.dispose();
      for (const d of jungle) d.dispose();
    },
  };
}
