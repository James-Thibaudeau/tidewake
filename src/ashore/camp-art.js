// New Saltmarsh up close, drawn (Phase 26.2): the near kit (camp-near.js) and the trodden paths with their texture
// (town-ground.js's), on top of the camp as the sea draws it (sea-camp.js: tents, frames, houses, the scaffolding and its
// stair). Two draws more than from the sea on High, one on Low:
//   the paths    the sea's own ribbons, with a texture: they take the place of its flat ones
//   the things   everything of the near kit in one batch, and its ink (not on Low)
// It is a town's near kit to whoever builds the walk (ashore/town-art.js buildTownNear): the same options, the same back.
//   const near = buildCampNear({ level, sea });   // sea: what sea-camp.js's buildCamp gave
//   group.add(near.group); near.show(true);       // in the island's own space
//   walk on near.level; … near.dispose();
import * as THREE from 'three';
import { thinOutline } from '../props.js';
import { townGeometry, townMaterial } from '../town-material.js';
import { meshCampNear, walkCamp } from '../camp-near.js';
import { groundGeometry, groundMaterial } from './town-art.js';

/**
 * The camp's near kit, in its island's own space. `level`: ashore/camp-level.js's; `sea`: the camp as the sea draws it, at the
 * same look; `low`: the Low quality one; `parcel`: the colour of the cloth the keepsake by the bench is done up in, or null for
 * none. Returns null with nothing to go on, else buildTownNear's { group, ground, things, low, level, solids, near, cost, show(on),
 * inside (null: there is nothing here to go up inside), takeParcel(), dispose() }.
 */
export function buildCampNear({ level, sea, low = sea?.low ?? false, parcel = null }) {
  if (!level || !sea?.pathParts) return null;
  const N = meshCampNear(level, { low, parcel, lanterns: sea.lanterns }), group = new THREE.Group();
  group.name = 'camp-near';
  const ground = new THREE.Mesh(groundGeometry([sea.pathParts], { lane: 'earth' }), groundMaterial());
  ground.receiveShadow = true;
  ground.userData.noCast = true;
  const g = townGeometry(N.things), things = new THREE.Mesh(g, townMaterial());
  things.castShadow = true;
  group.add(ground, things);
  const ink = low ? null : new THREE.Mesh(g, thinOutline);
  if (ink) group.add(ink);
  const show = (on) => { group.visible = on; sea.onFoot(on); };
  return {
    group, ground, things, low, level: walkCamp(level, N), solids: N.solids, near: N.near, inside: null, show,
    cost: { calls: sea.cost.calls + (low ? 1 : 2) - (level.way.feature === 'scaffold' ? 1 : 0), triangles: sea.cost.triangles + N.things.triangles * (low ? 1 : 2) },
    // (it is the last of the batch; the ink's copy goes by the same range: toon.js)
    takeParcel() { g.setDrawRange(0, N.before * 3); },
    dispose() { show(false); ground.geometry.dispose(); g.dispose(); ink?.geometry.dispose(); },
  };
}
