// Old Saltmarsh as a walkable level: what is left of Saltmarsh Harbor after
// its mountain woke (Phase 13.3), hand-built like Tumbledown Key and picked by
// the island's name in ashore.js once world.applyEruption() has run.
// saltmarsh-layout.js says where everything is (and is checked in Node),
// saltmarsh-art.js draws the pieces; this file puts it together: the island's
// ground, the town's masonry under its ash, the houses' walls, the things
// lying about, the new basalt in the stream, the lava (its stream down every
// terrace and the hill, its falls, the glow of its banks, brighter after
// dark), steam, the smoke over the top, and the burnt
// trees on the hill, which nobody reaches.
//
// It is made of a volcanic island's mechanics (hazards.js): a steam vent,
// crumbling basalt and lava, here in pools with straight sides. Nothing lives
// on it: no crabs, no gulls, no flower. Follows the level contract in
// shapes.js, plus:
//   vents, crumbles, pools   what hazards.js runs on
//   questSpots               { seeds, charts, tools, bell }: where each of the refugees' quests keeps
//                            its item (ashore.js puts a quest's item at `q.spot`)
//   update(dt, t, { night, hazards })   the lava, steam, smoke, crumbling pieces and the glow
import * as THREE from 'three';
import { merge, propMaterial, thinOutline, PROPS } from '../props.js';
import { toonGradient, toonMaterial } from '../toon.js';
import { mulberry32, TAU } from '../util.js';
import { rowboatStakeParts } from './rowboat-art.js';
import { buildSaltmarshLayout, saltGround, inland, SALT } from './saltmarsh-layout.js';
import { groundGeometry, blockParts, houseParts, thingParts, spireParts, lavaGeometry, glowParts, hillStream, MADE } from './saltmarsh-art.js';
import { pieceArt, MADE as BASALT } from './cinderhorn-art.js';
import { dress } from '../dress.js';
import { lavaTexture, ventSteam, crumblingPieces } from './volcanic-life.js';

/** Burnt trees and dark rocks on the hill, pebbles on the strand: clear of the town, the stream and the top. Returns its meshes. */
function buildDecor(L, group, quality) {
  const rng = mulberry32(1303), buckets = {}, P = SALT.peak, stood = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const put = (type, x, y, z, s) => {
    q.setFromAxisAngle(up, rng() * TAU);
    m.compose(v.set(x, y, z), q, sc.set(s, s * (0.85 + rng() * 0.3), s));
    (buckets[type] ||= []).push(m.clone());
  };
  const want = quality === 'low' ? 110 : 230;
  for (let n = 0, done = 0; n < 5000 && done < want; n++) {
    const x = (rng() * 2 - 1) * SALT.hx, z = (rng() * 2 - 1) * SALT.hz, d = inland(x, z), roll = rng();
    if (d < 1.5 || !L.clear(x, z, 1.5) || Math.hypot(x - P.x, z - P.z) < 9) continue;
    if (z < SALT.town.z0 + 2 && z > P.z - 2) { const S = hillStream(z); if (Math.abs(x - S.x) < S.half + 2.5) continue; }
    const y = saltGround(x, z);
    if (d < 11) {
      // the strand, which you walk: nothing to bump into
      if (roll < 0.5) put('pebble', x, y - 0.03, z, 1 + rng() * 1.8);
      else continue;
    } else if (roll < 0.42) {
      if (stood.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 5)) continue;
      put('deadTree', x, y - 0.2, z, 1.2 + rng() * 1.1);
      stood.push([x, z]);
    } else if (roll < 0.85) put('darkRock', x, y - 0.15, z, 0.8 + rng() * 1.6);
    else put('pebble', x, y - 0.03, z, 1.2 + rng() * 2);
    done++;
  }
  const made = [];
  for (const [type, mats] of Object.entries(buckets)) {
    if (!PROPS[type]) continue;
    for (const mat of [propMaterial, thinOutline]) {
      const mesh = new THREE.InstancedMesh(PROPS[type], mat, mats.length);
      mats.forEach((mm, i) => mesh.setMatrixAt(i, mm));
      mesh.computeBoundingSphere();
      mesh.name = 'saltmarsh:' + type;
      group.add(mesh);
      made.push(mesh);
    }
  }
  return made;
}

/** Build the walkable Old Saltmarsh for island I. opts: { quality }. */
export function buildSaltmarshLevel(I, opts = {}) {
  const L = buildSaltmarshLayout();
  const group = new THREE.Group();
  group.name = `ashore:${I?.name || 'old-saltmarsh'}`;
  const own = [];
  const solid = (parts, name, mat = propMaterial, ink = true) => {
    const geo = merge(parts);
    for (const g of parts) g.dispose();
    geo.computeBoundingSphere();
    own.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    if (mat === propMaterial) mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    if (ink) group.add(new THREE.Mesh(geo, thinOutline));
    return mesh;
  };

  // the ground
  const groundMat = toonMaterial({ vertexColors: true, gradientMap: toonGradient() }, { rim: false });
  const ground = new THREE.Mesh(groundGeometry(), groundMat);
  ground.name = 'saltmarsh:ground';
  ground.receiveShadow = true;
  group.add(ground);
  own.push(ground.geometry, groundMat);

  // the town under its ash; what is left of the houses; the things lying about
  const town = [];
  L.blocks.forEach((b, n) => town.push(...blockParts(b, n)));
  solid(dress(town, MADE), 'saltmarsh:town');
  const walls = [];
  L.houses.forEach((H, n) => walls.push(...houseParts(H, n)));
  solid(dress(walls, MADE), 'saltmarsh:houses');
  solid([...dress(thingParts(L), MADE), ...dress(rowboatStakeParts(L.rowboat), 'wood')], 'saltmarsh:things');
  // the new basalt: every piece that holds (the ones that crumble are drawn on their own, so they can fall)
  const rock = [...spireParts(L)];
  for (const p of L.pieces) if (!p.crumble && p.kind !== 'block') rock.push(...pieceArt(p));
  solid(dress(rock, BASALT), 'saltmarsh:basalt');

  // the lava: lying in its bed, and pouring from one terrace to the next and down the hill
  const tex = lavaTexture(0x5a17), fallTex = lavaTexture(0x5a18);
  const lavaMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
  const fallMat = new THREE.MeshBasicMaterial({ map: fallTex, color: 0xffe0b0, side: THREE.DoubleSide });
  const LG = lavaGeometry(L);
  const flat = new THREE.Mesh(LG.flat, lavaMat), falls = new THREE.Mesh(LG.falls, fallMat);
  flat.name = 'saltmarsh:lava'; falls.name = 'saltmarsh:lava-falls';
  group.add(flat, falls);
  own.push(tex, fallTex, lavaMat, fallMat, LG.flat, LG.falls);
  // the glowing lips of its banks: unlit, brighter after dark
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  solid(glowParts(L), 'saltmarsh:glow', glowMat, false);
  own.push(glowMat);

  // steam: the vent that throws you, and where the stream meets the sea; and the pieces that crumble
  const LV = SALT.lava, sea = SALT.hz + 0.6;
  const steam = ventSteam([...L.vents, ...[0.2, 0.5, 0.8].map((k) => ({ x: LV.x0 + (LV.x1 - LV.x0) * k, y: 0.1, z: sea + (k === 0.5 ? 0.7 : 0), lift: 1 }))]);
  const fallers = crumblingPieces(L.pieces.filter((p) => p.crumble), (p) => dress(pieceArt(p), BASALT));
  group.add(steam.group, fallers.group);
  // smoke over the top, still rising
  const puffGeo = new THREE.IcosahedronGeometry(1, 1), puffs = [], P = SALT.peak, topY = saltGround(P.x, P.z);
  own.push(puffGeo);
  for (let k = 0; k < (opts.quality === 'low' ? 5 : 9); k++) {
    const mat = new THREE.MeshBasicMaterial({ color: k % 2 ? 0x5a5250 : 0x6d6562, transparent: true, opacity: 0, depthWrite: false });
    const puff = new THREE.Mesh(puffGeo, mat);
    puff.name = 'saltmarsh:smoke';
    puff.userData.noCast = true;
    group.add(puff);
    own.push(mat);
    puffs.push({ puff, mat, at: k / 9, x: ((k * 5) % 7 - 3) * 0.8, z: ((k * 3) % 5 - 2) * 0.9, r: 2.4 + (k % 4) * 0.7 });
  }

  const decor = buildDecor(L, group, opts.quality);

  function update(dt, t, { night = 0, hazards = null } = {}) {
    tex.offset.y = (tex.offset.y - dt * 0.02 + 1) % 1;
    fallTex.offset.y = (fallTex.offset.y - dt * 0.4 + 1) % 1;
    lavaMat.color.setScalar(0.94 + 0.06 * Math.sin(t * 0.9));
    glowMat.color.setScalar((0.55 + 0.45 * night) * (0.9 + 0.1 * Math.sin(t * 1.3)));
    for (const p of puffs) {
      const k = (p.at + t * 0.035) % 1;
      p.puff.position.set(P.x + p.x + k * 16, topY + 1 + k * 30, P.z + p.z - k * 7);
      p.puff.scale.setScalar(p.r * (0.6 + k * 2.6));
      p.mat.opacity = 0.55 * Math.sin(Math.PI * k) ** 0.8;
    }
    steam.update(t, hazards);
    fallers.update(dt, t, hazards);
  }
  update(0, 0);

  return {
    group,
    colliders: L.colliders,
    groundAt: L.groundAt,
    groundTag: L.groundTag,
    waterY: L.waterY,
    bounds: L.bounds,
    shoal: L.shoal,
    spawn: L.spawn,
    exit: L.exit,
    rowboat: L.rowboat, // the boat itself, which floats (rowboat.js)
    checkpoints: L.checkpoints,
    coins: L.coins,
    caches: L.caches,
    chests: L.chests,
    summit: L.summit,
    vault: L.vault,
    questSpots: L.questSpots,
    leftBehind: L.leftBehind, // (Saltmarsh's keepsake, if you never climbed the tower: town-bench.js)
    // hazards (hazards.js): the vent that throws you, the rock that crumbles, the stream of lava
    vents: L.vents,
    crumbles: L.crumbles,
    pools: L.pools,
    update,
    dispose() {
      group.removeFromParent();
      for (const o of own) o.dispose();
      for (const d of decor) d.dispose();
      steam.dispose();
      fallers.dispose();
    },
  };
}
